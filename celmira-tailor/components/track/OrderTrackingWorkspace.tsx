"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { InvoicePaymentPanel } from "@/components/track/InvoicePaymentPanel";
import { OrderHistoryLog } from "@/components/track/OrderHistoryLog";
import { OrderJourneyStepper } from "@/components/track/OrderJourneyStepper";
import { OrderShippingInfo } from "@/components/track/OrderShippingInfo";
import { StatusBadge } from "@/components/track/StatusBadge";
import { buttonClass } from "@/components/ui/ButtonLink";
import { StatusMessage } from "@/components/ui/StatusMessage";
import {
  ArrowRight,
  ChatIcon,
  LockIcon,
  SearchIcon,
  ShieldIcon,
} from "@/components/ui/icons";
import { buildChatHref } from "@/lib/chat";
import { startChatRealtime } from "@/lib/chat-realtime";
import { getMeasurementTemplateById } from "@/lib/measurement-studio";
import { getOrderJourney } from "@/lib/order-journey";
import {
  createDefaultAdminPaymentConfig,
  formatDateOnlyId,
  formatDateTimeId,
  getPaymentSummaryBadge,
  maskOrderContact,
} from "@/lib/order-tracking";
import {
  fetchCustomerAccountApi,
  fetchCustomerOrdersApi,
  fetchTrackedOrderApi,
  respondToQuoteApi,
  uploadPaymentProofApi,
  verifyTrackingOrderApi,
} from "@/lib/orders-client";
import {
  clearOrderVerifiedInSession,
  loadSubmittedOrders,
  markOrderVerifiedInSession,
  updateSubmittedOrder,
} from "@/lib/storage/tailor-store";
import type {
  AdminPaymentConfig,
  PaymentStage,
  SubmittedOrder,
} from "@/lib/types/tailor";

export function OrderTrackingWorkspace() {
  const searchParams = useSearchParams();

  // Daftar singkat pesanan yang pernah dibuat di perangkat ini (hanya untuk membantu mengisi kode)
  const [recentOrders, setRecentOrders] = useState<SubmittedOrder[]>([]);
  const [activeOrder, setActiveOrder] = useState<SubmittedOrder | null>(null);
  const [paymentConfig, setPaymentConfig] = useState<AdminPaymentConfig>(
    createDefaultAdminPaymentConfig
  );
  const [hydrated, setHydrated] = useState(false);
  const [accountPhone, setAccountPhone] = useState<string | null>(null);

  const [orderCodeInput, setOrderCodeInput] = useState("");
  const [verifierInput, setVerifierInput] = useState("");
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [isBusy, setIsBusy] = useState(false);

  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const loadMergedSessionOrders = useCallback(async () => {
    const localOrders = loadSubmittedOrders();
    try {
      const serverRes = await fetchCustomerOrdersApi();
      const byCode = new Map<string, SubmittedOrder>();
      for (const item of serverRes.orders) {
        byCode.set(item.orderCode.toUpperCase(), item);
      }
      for (const item of localOrders) {
        const key = item.orderCode.toUpperCase();
        if (!byCode.has(key)) byCode.set(key, item);
      }
      const merged = Array.from(byCode.values()).sort((a, b) =>
        b.updatedAt.localeCompare(a.updatedAt)
      );
      setRecentOrders(merged);
    } catch {
      setRecentOrders(localOrders);
    }
  }, []);

  const refreshActiveOrder = useCallback(async (orderCode: string) => {
    try {
      const data = await fetchTrackedOrderApi(orderCode);
      setActiveOrder(data.order);
      setPaymentConfig(data.paymentConfig);
      updateSubmittedOrder(data.order);
      await loadMergedSessionOrders();
    } catch {
      // Abaikan error sementara saat polling/reconnect
    }
  }, [loadMergedSessionOrders]);

  useEffect(() => {
    let active = true;

    void (async () => {
      await loadMergedSessionOrders().catch(() => undefined);
      if (!active) return;
      setHydrated(true);

      const urlCode =
        searchParams.get("code") ??
        (typeof window !== "undefined"
          ? new URLSearchParams(window.location.search).get("code")
          : null);

      if (urlCode) {
        const cleanCode = urlCode.trim().toUpperCase();
        setOrderCodeInput(cleanCode);
        // Pesanan milik akun yang sedang masuk akan langsung terbuka tanpa 2FA.
        try {
          const data = await fetchTrackedOrderApi(cleanCode);
          if (!active) return;
          setActiveOrder(data.order);
          setPaymentConfig(data.paymentConfig);
          markOrderVerifiedInSession(data.order.orderCode);
          updateSubmittedOrder(data.order);
          void loadMergedSessionOrders();
        } catch {
          // Belum terverifikasi: biarkan form 2FA tampil dengan kode terisi
        }
        return;
      }

      // Tanpa kode pesanan: pemilik sesi akun langsung melihat pesanan terbaru
      // milik akunnya karena GET /api/track/[orderCode] mengizinkan akses akun.
      try {
        const me = await fetchCustomerAccountApi();
        if (!active || !me.authenticated || !me.account) return;
        setAccountPhone(me.account.phone);
        const res = await fetchCustomerOrdersApi();
        if (!active) return;
        const latest = res.orders[0];
        if (!latest) return;
        const data = await fetchTrackedOrderApi(latest.orderCode);
        if (!active) return;
        setActiveOrder(data.order);
        setPaymentConfig(data.paymentConfig);
        markOrderVerifiedInSession(data.order.orderCode);
        updateSubmittedOrder(data.order);
      } catch {
        // Akun tanpa pesanan atau pesanan lama tanpa customer_account_id.
      }
    })();

    return () => {
      active = false;
    };
  }, [searchParams, loadMergedSessionOrders]);

  // Sinkronisasi real-time saat admin mengirim penawaran, memverifikasi DP, atau memperbarui tahap produksi
  useEffect(() => {
    if (!activeOrder) return;
    const targetCode = activeOrder.orderCode;
    return startChatRealtime({
      role: "customer",
      enabled: true,
      onEvent: (event) => {
        if (
          event.type === "order:updated" &&
          (!event.orderCode || event.orderCode.toUpperCase() === targetCode.toUpperCase())
        ) {
          void refreshActiveOrder(targetCode);
        }
      },
      onSyncNeeded: () => refreshActiveOrder(targetCode),
    });
  }, [activeOrder?.orderCode, refreshActiveOrder]);

  const handleVerifyLookup = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLookupError(null);
    setActionFeedback(null);
    setActionError(null);
    setIsLookingUp(true);

    try {
      const data = await verifyTrackingOrderApi(orderCodeInput, verifierInput);
      setActiveOrder(data.order);
      setPaymentConfig(data.paymentConfig);
      markOrderVerifiedInSession(data.order.orderCode);
      updateSubmittedOrder(data.order);
      await loadMergedSessionOrders();
    } catch (err) {
      setLookupError(
        err instanceof Error
          ? err.message
          : "Kombinasi nomor pesanan dan identitas verifikasi tidak cocok."
      );
      setActiveOrder(null);
    } finally {
      setIsLookingUp(false);
    }
  };

  const handleRespondQuote = async (decision: "approve" | "reject", rejectionReason?: string) => {
    if (!activeOrder) return;
    setActionFeedback(null);
    setActionError(null);
    setIsBusy(true);

    try {
      const { order: saved } = await respondToQuoteApi(
        activeOrder.orderCode,
        decision,
        rejectionReason
      );
      setActiveOrder(saved);
      updateSubmittedOrder(saved);
      setRecentOrders(loadSubmittedOrders());
      setActionFeedback(
        decision === "approve"
          ? `Penawaran disetujui. Invoice DP ${saved.invoice.dpInvoiceNumber ?? ""} telah diterbitkan dengan batas waktu ${paymentConfig.dpWindowHours} jam.`
          : "Penawaran telah ditolak dan tercatat pada riwayat pesanan."
      );
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Gagal memproses keputusan penawaran."
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleUploadProof = async (payload: {
    stage: PaymentStage;
    file: File;
    customerNote?: string;
  }) => {
    if (!activeOrder) return;
    setActionFeedback(null);
    setActionError(null);
    setIsBusy(true);

    try {
      const { order: saved } = await uploadPaymentProofApi(activeOrder.orderCode, payload);
      setActiveOrder(saved);
      updateSubmittedOrder(saved);
      setRecentOrders(loadSubmittedOrders());
      setActionFeedback(
        payload.stage === "dp"
          ? "Bukti pembayaran DP berhasil diunggah ke server dan sedang menunggu verifikasi manual oleh admin."
          : "Bukti pelunasan berhasil diunggah ke server dan sedang menunggu verifikasi manual oleh admin."
      );
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Gagal mengunggah bukti pembayaran."
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleLockOrder = () => {
    clearOrderVerifiedInSession(activeOrder?.orderCode);
    setActiveOrder(null);
    setVerifierInput("");
    setActionFeedback(null);
    setActionError(null);
  };

  return (
    <div className="shell py-12 sm:py-16 lg:py-20">
      {/* Header halaman */}
      <div className="max-w-3xl">
        <p className="eyebrow">Lacak Pesanan & Invoice</p>
        <h1 className="mt-4 text-balance text-[2.2rem] leading-[1.1] text-espresso sm:text-[3rem]">
          Pantau pesanan dan tagihan Anda.
        </h1>
        <p className="mt-4 text-pretty text-[0.9875rem] leading-[1.85] text-muted">
          Masukkan nomor pesanan dan verifikasi identitas untuk melihat invoice serta progres
          jahitan Anda.
        </p>
      </div>

      {accountPhone ? (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-800/20 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-900">
          <p className="leading-relaxed">
            Anda masuk sebagai <strong>{accountPhone}</strong>. Pesanan milik akun ini terbuka
            tanpa verifikasi ulang; pengunjung tanpa sesi akun tetap wajib 2FA.
          </p>
          <Link className="font-medium underline underline-offset-4" href="/akun">
            Kelola Akun &amp; Semua Pesanan
          </Link>
        </div>
      ) : null}

      {/* Form verifikasi akses tracking yang aman */}
      <div className="mt-10 grid gap-6 lg:grid-cols-12">
        <section className="rounded-[1.75rem] border border-cocoa/15 bg-cream/55 p-6 sm:p-7 lg:col-span-7">
          <div className="flex items-center gap-2.5 text-espresso">
            <ShieldIcon className="h-5 w-5 text-cocoa" />
            <h2 className="font-[family-name:var(--font-display)] text-xl">
              Verifikasi Identitas Pesanan
            </h2>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-muted">
            Masukkan nomor pesanan dan nomor WhatsApp atau Kode Akses Tracking untuk melanjutkan.
          </p>

          <form className="mt-5 space-y-4" onSubmit={handleVerifyLookup}>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  className="block text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-cocoa"
                  htmlFor="track-order-code"
                >
                  Nomor Pesanan
                </label>
                <input
                  autoComplete="off"
                  className="mt-1.5 w-full rounded-2xl border border-cocoa/20 bg-ivory px-4 py-3 text-sm font-medium uppercase tracking-[0.06em] text-espresso placeholder:normal-case placeholder:tracking-normal placeholder:text-muted/65 focus:border-cocoa focus:outline-none"
                  id="track-order-code"
                  onChange={(event) => setOrderCodeInput(event.target.value)}
                  placeholder="Contoh: CT-20261125-AB12"
                  required
                  type="text"
                  value={orderCodeInput}
                />
              </div>

              <div>
                <label
                  className="block text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-cocoa"
                  htmlFor="track-verifier"
                >
                  Nomor WhatsApp / Kode Akses Tracking
                </label>
                <input
                  autoComplete="off"
                  className="mt-1.5 w-full rounded-2xl border border-cocoa/20 bg-ivory px-4 py-3 text-sm text-espresso placeholder:text-muted/65 focus:border-cocoa focus:outline-none"
                  id="track-verifier"
                  onChange={(event) => setVerifierInput(event.target.value)}
                  placeholder="0812xxxx atau kode 6 karakter"
                  required
                  type="text"
                  value={verifierInput}
                />
              </div>
            </div>

            {lookupError ? (
              <StatusMessage id="track-lookup-error" variant="error">
                {lookupError}
              </StatusMessage>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="flex items-center gap-1.5 text-[0.6875rem] text-muted">
                <LockIcon className="h-3.5 w-3.5 text-cocoa" />
                Dilindungi verifikasi dua faktor (kode pesanan + identitas terdaftar)
              </p>
              <button
                className={buttonClass("solid")}
                disabled={isLookingUp}
                type="submit"
              >
                <SearchIcon className="h-4 w-4" />
                {isLookingUp ? "Memverifikasi..." : "Buka Tracking Pesanan"}
              </button>
            </div>
          </form>
        </section>

        {/* Daftar pesanan tersimpan pada perangkat ini (tetap ter-masking & wajib verifikasi) */}
        <aside className="rounded-[1.75rem] border border-cocoa/14 bg-ivory p-6 sm:p-7 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-[family-name:var(--font-display)] text-lg text-espresso">
              Pesanan di Perangkat Ini
            </h2>
            <span className="rounded-full border border-cocoa/18 bg-cream px-2.5 py-0.5 text-[0.625rem] font-medium uppercase tracking-[0.14em] text-cocoa">
              {hydrated ? `${recentOrders.length} pesanan` : "Memuat..."}
            </span>
          </div>

          {!hydrated ? (
            <p className="mt-4 text-xs text-muted">Memuat riwayat kode pesanan...</p>
          ) : recentOrders.length === 0 ? (
            <div className="mt-4 space-y-4">
              <p className="text-xs leading-relaxed text-muted">
                Belum ada riwayat pesanan di perangkat ini. Anda tetap dapat melacak pesanan yang
                dibuat di perangkat lain dengan memasukkan Nomor Pesanan dan WhatsApp/Kode Akses
                pada formulir di samping.
              </p>
              <Link className={buttonClass("outline")} href="/orders">
                Buat Pesanan Custom
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <div className="mt-4 space-y-2.5">
              <p className="text-[0.6875rem] leading-relaxed text-muted">
                Klik kode pesanan untuk mengisi kolom nomor pesanan. Anda tetap wajib memasukkan
                WhatsApp terdaftar atau Kode Akses Tracking untuk membuka detailnya.
              </p>
              <ul className="max-h-56 space-y-2 overflow-y-auto pr-1">
                {recentOrders.map((item) => {
                  const journey = getOrderJourney(item);
                  const isSelectedCode =
                    orderCodeInput.trim().toUpperCase() === item.orderCode.toUpperCase();
                  return (
                    <li key={item.id}>
                      <button
                        className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-3.5 py-3 text-left transition-colors ${
                          isSelectedCode
                            ? "border-espresso/45 bg-cream/85"
                            : "border-cocoa/12 bg-cream/35 hover:border-cocoa/35 hover:bg-cream/65"
                        }`}
                        onClick={() => {
                          setOrderCodeInput(item.orderCode);
                          setLookupError(null);
                        }}
                        type="button"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-mono text-xs font-semibold text-espresso">
                            {item.orderCode}
                          </p>
                          <p className="mt-0.5 truncate text-[0.6875rem] text-muted">
                            {item.categoryName} · WA {maskOrderContact(item.customer.whatsapp)}
                          </p>
                        </div>
                        <StatusBadge
                          className="shrink-0"
                          label={journey.subStatus || journey.stageLabel}
                          tone={journey.tone}
                        />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </aside>
      </div>

      {/* Konten Tracking Terverifikasi */}
      {activeOrder ? (
        <div className="mt-10 space-y-7">
          {/* Ringkasan Identitas & Status Pesanan */}
          <section className="rounded-[2rem] border border-cocoa/18 bg-cream/55 p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-cocoa/12 pb-6">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-cocoa">
                    {activeOrder.orderCode}
                  </span>
                  {(() => {
                    const orderBadge = getOrderJourney(activeOrder);
                    const orderLabel =
                      orderBadge.subStatus || orderBadge.stageLabel;
                    const paymentBadge = getPaymentSummaryBadge(activeOrder);
                    const isDuplicateLabel =
                      orderLabel.trim().toLowerCase() ===
                      paymentBadge.label.trim().toLowerCase();

                    return (
                      <>
                        <StatusBadge label={orderLabel} tone={orderBadge.tone} />
                        {!isDuplicateLabel ? (
                          <StatusBadge label={paymentBadge.label} tone={paymentBadge.tone} />
                        ) : null}
                      </>
                    );
                  })()}
                </div>
                <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl text-espresso sm:text-3xl">
                  {activeOrder.designTitle}
                </h2>
                <p className="mt-1 text-sm text-muted">
                  {getOrderJourney(activeOrder).helperText}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <Link
                  className="inline-flex items-center gap-1.5 rounded-full bg-espresso px-4 py-2 text-xs font-medium text-ivory transition-colors hover:bg-cocoa"
                  href={buildChatHref({
                    source: "track",
                    orderCode: activeOrder.orderCode,
                    category: activeOrder.categoryId,
                  })}
                >
                  <ChatIcon className="h-3.5 w-3.5" />
                  Tanya Admin di Chat
                </Link>
                <button
                  className="rounded-full border border-cocoa/25 bg-ivory px-4 py-2 text-xs font-medium text-espresso transition-colors hover:border-espresso"
                  onClick={handleLockOrder}
                  type="button"
                >
                  Tutup / Ganti Pesanan
                </button>
              </div>
            </div>

            <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-cocoa/10 bg-ivory p-4">
                <dt className="text-[0.625rem] font-semibold uppercase tracking-[0.16em] text-muted">
                  Identitas Pesanan
                </dt>
                <dd className="mt-1.5 font-medium text-espresso">
                  {activeOrder.customer.fullName}
                </dd>
                <dd className="mt-0.5 text-xs text-muted">{activeOrder.customer.whatsapp}</dd>
              </div>

              <div className="rounded-2xl border border-cocoa/10 bg-ivory p-4">
                <dt className="text-[0.625rem] font-semibold uppercase tracking-[0.16em] text-muted">
                  Jenis Pakaian &amp; Tanggal Pesan
                </dt>
                <dd className="mt-1.5 font-medium text-espresso">{activeOrder.categoryName}</dd>
                <dd className="mt-0.5 text-xs text-muted">
                  Dipesan {formatDateTimeId(activeOrder.createdAt)}
                </dd>
              </div>

              <div className="rounded-2xl border border-cocoa/10 bg-ivory p-4">
                <dt className="text-[0.625rem] font-semibold uppercase tracking-[0.16em] text-muted">
                  Tahap Pesanan Saat Ini
                </dt>
                <dd className="mt-1.5 font-medium text-espresso">
                  {getOrderJourney(activeOrder).stageLabel}
                </dd>
                <dd className="mt-0.5 text-xs text-muted">
                  {getOrderJourney(activeOrder).stage
                    ? `Tahap ${getOrderJourney(activeOrder).stage} dari 6`
                    : "Pesanan dibatalkan"}
                </dd>
              </div>

              <div className="rounded-2xl border border-cocoa/10 bg-ivory p-4">
                <dt className="text-[0.625rem] font-semibold uppercase tracking-[0.16em] text-muted">
                  Estimasi Penyelesaian Admin
                </dt>
                <dd className="mt-1.5 font-medium text-espresso">
                  {formatDateOnlyId(activeOrder.estimatedCompletionDate)}
                </dd>
                <dd className="mt-0.5 text-xs text-muted">
                  {activeOrder.delivery.method === "shipping"
                    ? `Pengiriman ke ${activeOrder.delivery.city}`
                    : "Ambil sendiri di butik"}
                </dd>
              </div>
            </dl>

            {/* Enam langkah status pesanan */}
            <div className="mt-6 border-t border-cocoa/12 pt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[0.625rem] font-semibold uppercase tracking-[0.18em] text-cocoa">
                  Status Pesanan
                </p>
                <p className="text-[0.6875rem] text-muted">
                  {getOrderJourney(activeOrder).subStatus}
                </p>
              </div>
              <OrderJourneyStepper order={activeOrder} />
            </div>

            {/* Ringkasan spesifikasi busana */}
            <div className="mt-5 grid gap-3 rounded-2xl border border-cocoa/10 bg-ivory/85 p-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <span className="text-[0.625rem] uppercase tracking-[0.14em] text-muted">
                  Bahan &amp; Warna
                </span>
                <p className="mt-0.5 font-medium text-espresso">
                  {activeOrder.specifications.fabric} · {activeOrder.specifications.colorName}
                </p>
              </div>
              <div>
                <span className="text-[0.625rem] uppercase tracking-[0.14em] text-muted">
                  Lengan &amp; Kerah
                </span>
                <p className="mt-0.5 font-medium text-espresso">
                  {activeOrder.specifications.sleeveStyle} · {activeOrder.specifications.collarStyle}
                </p>
              </div>
              <div>
                <span className="text-[0.625rem] uppercase tracking-[0.14em] text-muted">
                  Panjang Busana
                </span>
                <p className="mt-0.5 font-medium text-espresso">
                  {activeOrder.specifications.lengthOption}
                </p>
              </div>
              <div>
                <span className="text-[0.625rem] uppercase tracking-[0.14em] text-muted">
                  Metode Ukuran
                </span>
                <p className="mt-0.5 font-medium text-espresso">
                  {activeOrder.measurements.mode === "profile"
                    ? `Profil: ${activeOrder.measurements.profileName ?? "Tersimpan"}`
                    : activeOrder.measurements.mode === "sample_garment"
                      ? "Menggunakan baju contoh"
                      : "Input ukuran manual"}
                </p>
              </div>
            </div>

            {/* Snapshot Ukuran Terkunci & Lampiran Referensi */}
            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              <div className="rounded-2xl border border-cocoa/10 bg-ivory/85 p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-cocoa">
                    Snapshot Ukuran Pesanan (Terkunci)
                  </span>
                  {activeOrder.measurements.templateId ? (
                    <span className="text-[0.625rem] text-muted">
                      Template {getMeasurementTemplateById(activeOrder.measurements.templateId).shortLabel}
                    </span>
                  ) : null}
                </div>
                {activeOrder.measurements.mode === "sample_garment" ? (
                  <p className="mt-2 text-espresso">
                    {activeOrder.measurements.sampleGarmentNote || "Replikasi baju contoh."}
                  </p>
                ) : (
                  <dl className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {(
                      [
                        ["Lingkar badan", activeOrder.measurements.values.bust],
                        ["Lingkar pinggang", activeOrder.measurements.values.waist],
                        ["Lingkar panggul", activeOrder.measurements.values.hip],
                        ["Lebar bahu", activeOrder.measurements.values.shoulderWidth],
                        ["Panjang lengan", activeOrder.measurements.values.sleeveLength],
                        ["Panjang busana", activeOrder.measurements.values.garmentLength],
                        ["Lingkar leher", activeOrder.measurements.values.neckCircumference],
                        ...(activeOrder.measurements.templateId &&
                        activeOrder.measurements.extraValues
                          ? getMeasurementTemplateById(activeOrder.measurements.templateId)
                              .fields.filter((f) => f.storageTarget === "extra")
                              .map((f): [string, string] => [
                                f.shortLabel,
                                activeOrder.measurements.extraValues?.[f.key] ?? "",
                              ])
                          : []),
                      ] as Array<[string, string]>
                    )
                      .filter(([, val]) => val.trim().length > 0)
                      .map(([label, val]) => (
                        <div className="rounded-xl border border-cocoa/10 bg-cream/40 px-2.5 py-1.5" key={label}>
                          <dt className="text-[0.5625rem] uppercase tracking-[0.1em] text-muted">
                            {label}
                          </dt>
                          <dd className="font-semibold text-espresso">{val} cm</dd>
                        </div>
                      ))}
                  </dl>
                )}
              </div>

              <div className="rounded-2xl border border-cocoa/10 bg-ivory/85 p-4 text-xs">
                <span className="text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-cocoa">
                  Referensi Desain ({activeOrder.attachments.length})
                </span>
                {activeOrder.designModelName ? (
                  <p className="mt-1 text-muted">
                    Model:{" "}
                    <strong className="font-medium text-espresso">{activeOrder.designModelName}</strong>
                  </p>
                ) : null}
                {activeOrder.attachments.length === 0 ? (
                  <p className="mt-2 text-muted">Tidak ada file referensi terlampir.</p>
                ) : (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {activeOrder.attachments.map((att) => {
                      const src = att.url ?? att.previewDataUrl;
                      return (
                        <a
                          className="inline-flex items-center gap-2 rounded-xl border border-cocoa/15 bg-cream/40 px-2.5 py-1.5 text-espresso transition-colors hover:border-espresso"
                          href={src || "#"}
                          key={att.id}
                          rel="noreferrer"
                          target="_blank"
                        >
                          {att.kind === "image" && src ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              alt={att.name}
                              className="h-7 w-7 rounded-md object-cover"
                              src={src}
                            />
                          ) : null}
                          <span className="max-w-[10rem] truncate font-medium">{att.name}</span>
                        </a>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Invoice & Pembayaran + Informasi Pengiriman */}
          <div className="grid gap-7 xl:grid-cols-12">
            <div className="space-y-7 xl:col-span-7">
              <InvoicePaymentPanel
                errorMessage={actionError}
                feedbackMessage={actionFeedback}
                isBusy={isBusy}
                onRespondQuote={handleRespondQuote}
                onUploadProof={handleUploadProof}
                order={activeOrder}
                paymentConfig={paymentConfig}
              />
            </div>

            <div className="space-y-7 xl:col-span-5">
              <OrderShippingInfo order={activeOrder} />
            </div>
          </div>

          {/* Riwayat Status & Transaksi */}
          <OrderHistoryLog history={activeOrder.history} />
        </div>
      ) : null}
    </div>
  );
}
