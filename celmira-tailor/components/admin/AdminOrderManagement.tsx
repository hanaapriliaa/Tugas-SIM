"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, type ChangeEvent } from "react";
import { SIMULATED_ADMIN_ORDERS } from "@/lib/admin-order-simulation";
import type { AdminOrderActionBody } from "@/app/api/admin/orders/[orderId]/action/route";
import { AdminOrderCharts } from "@/components/admin/AdminOrderCharts";
import { OrderHistoryLog } from "@/components/track/OrderHistoryLog";
import { StatusBadge } from "@/components/track/StatusBadge";
import { buttonClass } from "@/components/ui/ButtonLink";
import {
  AlertCircleIcon,
  ArrowRight,
  ChatIcon,
  CheckIcon,
  ClockIcon,
  FileTextIcon,
  LockIcon,
  ReceiptIcon,
  SearchIcon,
  ShieldIcon,
  TrashIcon,
  TruckIcon,
  UploadIcon,
} from "@/components/ui/icons";
import {
  buildOrderWhatsAppUpdateMessage,
  buildOrdersCsv,
  buildWhatsAppChatUrl,
  computeAdminRevenueSummary,
} from "@/lib/admin-exports";
import { formatFileSize } from "@/lib/attachments";
import { validateAttachmentFile } from "@/lib/booking-validation";
import { startChatRealtime } from "@/lib/chat-realtime";
import { getMeasurementTemplateById } from "@/lib/measurement-studio";
import { getOrderJourney } from "@/lib/order-journey";
import {
  ORDER_STATUS_META,
  PRODUCTION_STAGES,
  canAdvanceToFulfillment,
  canStartProduction,
  createDefaultAdminPaymentConfig,
  formatDateOnlyId,
  formatDateTimeId,
  formatRupiah,
  getDpDeadlineState,
  getLatestPaymentByStage,
  getPaymentSummaryBadge,
  getProductionStageIndex,
  getProductionStageMeta,
  isPaymentVerified,
} from "@/lib/order-tracking";
import {
  deleteAdminQrisApi,
  fetchAdminOrderContextApi,
  fetchAdminOrdersApi,
  runAdminOrderActionApi,
  updateAdminPaymentConfigApi,
  uploadAdminQrisApi,
  type AdminOrderIntegratedContext,
} from "@/lib/orders-client";
import type {
  AdminPaymentConfig,
  OrderStatus,
  PaymentRecord,
  PaymentStage,
  ProductionStage,
  SubmittedOrder,
} from "@/lib/types/tailor";

type OrderFilter =
  | "all"
  | "pengajuan"
  | "penawaran"
  | "pembayaran"
  | "proses"
  | "pengiriman"
  | "selesai";

function matchesFilter(order: SubmittedOrder, filter: OrderFilter): boolean {
  if (filter === "all") return true;
  if (filter === "pengajuan") {
    return order.status === "menunggu_penawaran";
  }
  if (filter === "penawaran") {
    return order.status === "penawaran_dikirim" || order.status === "penawaran_ditolak";
  }
  if (filter === "pembayaran") {
    return (
      order.status === "menunggu_dp" ||
      order.status === "menunggu_verifikasi_dp" ||
      order.status === "perlu_tinjauan_admin" ||
      order.status === "selesai_jahit_menunggu_pelunasan" ||
      order.status === "menunggu_verifikasi_pelunasan"
    );
  }
  if (filter === "proses") {
    return order.status === "dalam_produksi";
  }
  if (filter === "pengiriman") {
    return (
      order.status === "siap_diambil_atau_dikirim" ||
      order.status === "dalam_pengiriman"
    );
  }
  return order.status === "selesai" || order.status === "dibatalkan";
}

function parseRupiahInput(raw: string): number {
  const digitsOnly = raw.replace(/[^0-9]/g, "");
  if (!digitsOnly) return NaN;
  return Number(digitsOnly);
}

type AdminOrderManagementProps = {
  focusedOrderCode?: string | null;
  onOpenOrderChat?: (orderCode: string, threadId?: string) => void;
};

export function AdminOrderManagement({
  focusedOrderCode,
  onOpenOrderChat,
}: AdminOrderManagementProps = {}) {
  const [orders, setOrders] = useState<SubmittedOrder[]>([]);
  const [paymentConfig, setPaymentConfig] = useState<AdminPaymentConfig>(
    createDefaultAdminPaymentConfig
  );
  const [hydrated, setHydrated] = useState(false);

  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [orderContext, setOrderContext] = useState<AdminOrderIntegratedContext | null>(null);
  const [filter, setFilter] = useState<OrderFilter>("all");
  const [chartStatusFilter, setChartStatusFilter] = useState<OrderStatus | "all">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [showQrisPanel, setShowQrisPanel] = useState(false);

  // Feedback state
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isActionBusy, setIsActionBusy] = useState(false);

  // QRIS form state
  const [merchantNameInput, setMerchantNameInput] = useState("");
  const [instructionsInput, setInstructionsInput] = useState("");
  const [dpHoursInput, setDpHoursInput] = useState("24");
  const [qrisError, setQrisError] = useState<string | null>(null);
  const [isQrisBusy, setIsQrisBusy] = useState(false);

  // Selected order action forms
  const [tailoringFeeInput, setTailoringFeeInput] = useState("");
  const [extraMaterialFeeInput, setExtraMaterialFeeInput] = useState("");
  const [otherFeeInput, setOtherFeeInput] = useState("");
  const [dpPercentInput, setDpPercentInput] = useState("50");
  const [designDecision, setDesignDecision] = useState<"approved" | "rejected">("approved");
  const [designNote, setDesignNote] = useState("");
  const [scheduleDecision, setScheduleDecision] = useState<"approved" | "rejected">("approved");
  const [scheduleAltDate, setScheduleAltDate] = useState("");
  const [scheduleNote, setScheduleNote] = useState("");
  const [rowDecisions, setRowDecisions] = useState<
    Record<string, { decision: "setuju" | "tidak_setuju"; saran: string }>
  >({});
  const [quoteShippingInput, setQuoteShippingInput] = useState("");
  const [quoteEstimateInput, setQuoteEstimateInput] = useState("");
  const [quoteNoteInput, setQuoteNoteInput] = useState("");

  const [dpVerifyNote, setDpVerifyNote] = useState("");
  const [settlementVerifyNote, setSettlementVerifyNote] = useState("");
  const [cancelReasonInput, setCancelReasonInput] = useState("");

  const [selectedStage, setSelectedStage] = useState<ProductionStage>("menunggu_produksi");
  const [stageNoteInput, setStageNoteInput] = useState("");
  const [estimateUpdateInput, setEstimateUpdateInput] = useState("");

  const [settlementShippingInput, setSettlementShippingInput] = useState("");
  const [settlementNoteInput, setSettlementNoteInput] = useState("");

  const [courierNameInput, setCourierNameInput] = useState("");
  const [trackingNumberInput, setTrackingNumberInput] = useState("");
  const [pickupNoteInput, setPickupNoteInput] = useState("");

  const refreshFromServer = useCallback(async (syncConfigInputs = false) => {
    try {
      const data = await fetchAdminOrdersApi();
      setOrders(data.orders);
      setPaymentConfig(data.paymentConfig);
      if (syncConfigInputs) {
        setMerchantNameInput(data.paymentConfig.qrisMerchantName ?? "");
        setInstructionsInput(data.paymentConfig.paymentInstructions);
        setDpHoursInput(String(data.paymentConfig.dpWindowHours));
      }
      setSelectedOrderId((prev) => {
        if (prev && data.orders.some((item) => item.id === prev)) return prev;
        return data.orders[0]?.id ?? null;
      });
    } catch (err) {
      if (process.env.NODE_ENV === "development") {
        setOrders((prev) => (prev.length > 0 ? prev : SIMULATED_ADMIN_ORDERS));
        setSelectedOrderId((prev) => prev ?? SIMULATED_ADMIN_ORDERS[0]?.id ?? null);
        setErrorMessage(null);
      } else {
        setErrorMessage(
          err instanceof Error ? err.message : "Gagal memuat daftar pesanan dari server."
        );
      }
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    void refreshFromServer(true);

    return startChatRealtime({
      role: "admin",
      enabled: true,
      onEvent: (event) => {
        if (event.type === "order:updated") {
          void refreshFromServer(false);
          window.dispatchEvent(new CustomEvent("celmira:order-updated"));
        }
      },
      onSyncNeeded: () => refreshFromServer(false),
    });
  }, [refreshFromServer]);

  useEffect(() => {
    if (!focusedOrderCode) return;
    const matched = orders.find((item) => item.orderCode === focusedOrderCode);
    if (matched) {
      setSelectedOrderId(matched.id);
      setFilter("all");
    }
  }, [focusedOrderCode, orders]);

  const selectedOrder = useMemo(
    () => orders.find((item) => item.id === selectedOrderId) ?? null,
    [orders, selectedOrderId]
  );

  // Muat konteks pelanggan & percakapan chat terkait dari D1 saat pesanan dipilih
  useEffect(() => {
    if (!selectedOrder?.id) {
      setOrderContext(null);
      return;
    }
    let active = true;
    void fetchAdminOrderContextApi(selectedOrder.id)
      .then((res) => {
        if (!active) return;
        setOrderContext(res.context);
      })
      .catch(() => {
        if (!active) return;
        setOrderContext(null);
      });
    return () => {
      active = false;
    };
  }, [selectedOrder?.id, selectedOrder?.updatedAt]);

  // Sinkronkan nilai form setiap kali admin memilih pesanan berbeda
  useEffect(() => {
    if (!selectedOrder) return;
    setTailoringFeeInput(
      selectedOrder.invoice.tailoringFee !== null ? String(selectedOrder.invoice.tailoringFee) : ""
    );
    setQuoteShippingInput(
      selectedOrder.delivery.method === "pickup"
        ? "0"
        : selectedOrder.invoice.shippingFee !== null
          ? String(selectedOrder.invoice.shippingFee)
          : ""
    );
    setQuoteEstimateInput(selectedOrder.estimatedCompletionDate ?? selectedOrder.targetDate ?? "");
    setQuoteNoteInput(selectedOrder.invoice.quoteNote ?? "");
    setSelectedStage(selectedOrder.productionStage);
    setEstimateUpdateInput(selectedOrder.estimatedCompletionDate ?? "");
    setSettlementShippingInput(
      selectedOrder.delivery.method === "pickup"
        ? "0"
        : selectedOrder.invoice.shippingFee !== null
          ? String(selectedOrder.invoice.shippingFee)
          : ""
    );
    setCourierNameInput(selectedOrder.courierName ?? "");
    setTrackingNumberInput(selectedOrder.trackingNumber ?? "");
    setPickupNoteInput(selectedOrder.pickupReadyNote ?? "");
    setDpVerifyNote("");
    setSettlementVerifyNote("");
    setCancelReasonInput("");
    setStageNoteInput("");
    setSettlementNoteInput("");
  }, [selectedOrder?.id, selectedOrder?.updatedAt]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders
      .filter((order) => {
        if (chartStatusFilter !== "all" && order.status !== chartStatusFilter) return false;
        if (!matchesFilter(order, filter)) return false;
        if (!q) return true;
        return (
          order.orderCode.toLowerCase().includes(q) ||
          order.customer.fullName.toLowerCase().includes(q) ||
          order.categoryName.toLowerCase().includes(q) ||
          order.designTitle.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [orders, filter, chartStatusFilter, searchQuery]);

  const kpis = useMemo(() => {
    const needsQuote = orders.filter(
      (item) => item.status === "menunggu_penawaran" || item.status === "penawaran_ditolak"
    ).length;
    const needsVerify = orders.filter(
      (item) =>
        item.status === "menunggu_verifikasi_dp" ||
        item.status === "menunggu_verifikasi_pelunasan"
    ).length;
    const inProduction = orders.filter(
      (item) => item.status === "dalam_produksi"
    ).length;
    const needsAttention = orders.filter(
      (item) => item.status === "perlu_tinjauan_admin" || getDpDeadlineState(item).requiresAdminReview
    ).length;

    return {
      total: orders.length,
      needsQuote,
      needsVerify,
      inProduction,
      needsAttention,
    };
  }, [orders]);

  const executeAdminAction = async (
    orderId: string,
    payload: AdminOrderActionBody,
    successMessage: string
  ) => {
    setFeedback(null);
    setErrorMessage(null);
    setIsActionBusy(true);
    try {
      const { order: saved } = await runAdminOrderActionApi(orderId, payload);
      setOrders((prev) => prev.map((item) => (item.id === saved.id ? saved : item)));
      setSelectedOrderId(saved.id);
      setFeedback(successMessage);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Gagal memproses aksi pesanan di server."
      );
    } finally {
      setIsActionBusy(false);
    }
  };

  const handleQrisUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setQrisError("QRIS resmi harus berupa gambar (JPG, PNG, atau WEBP).");
      return;
    }
    const validationErr = validateAttachmentFile(file);
    if (validationErr) {
      setQrisError(validationErr);
      return;
    }

    setQrisError(null);
    setIsQrisBusy(true);
    try {
      const { paymentConfig: updated } = await uploadAdminQrisApi(
        file,
        merchantNameInput.trim() || undefined
      );
      setPaymentConfig(updated);
      setFeedback("QRIS resmi berhasil diunggah ke penyimpanan server dan aktif pada invoice pelanggan.");
    } catch (err) {
      setQrisError(
        err instanceof Error ? err.message : "Gagal mengunggah gambar QRIS ke server."
      );
    } finally {
      setIsQrisBusy(false);
    }
  };

  const handleSavePaymentSettings = async () => {
    setQrisError(null);
    setIsQrisBusy(true);
    try {
      const hours = Math.max(1, Math.min(168, Number(dpHoursInput) || 24));
      const { paymentConfig: updated } = await updateAdminPaymentConfigApi({
        qrisMerchantName: merchantNameInput.trim() || null,
        paymentInstructions:
          instructionsInput.trim() || createDefaultAdminPaymentConfig().paymentInstructions,
        dpWindowHours: hours,
      });
      setPaymentConfig(updated);
      setDpHoursInput(String(updated.dpWindowHours));
      setFeedback("Pengaturan pembayaran resmi telah disimpan di server.");
    } catch (err) {
      setQrisError(
        err instanceof Error ? err.message : "Gagal menyimpan pengaturan pembayaran."
      );
    } finally {
      setIsQrisBusy(false);
    }
  };

  const handleClearQris = async () => {
    setQrisError(null);
    setIsQrisBusy(true);
    try {
      const { paymentConfig: updated } = await deleteAdminQrisApi();
      setPaymentConfig(updated);
      setFeedback("QRIS dihapus dari server. Halaman invoice pelanggan kini menampilkan status belum tersedia.");
    } catch (err) {
      setQrisError(err instanceof Error ? err.message : "Gagal menghapus QRIS.");
    } finally {
      setIsQrisBusy(false);
    }
  };

  const renderPaymentVerificationCard = (
    order: SubmittedOrder,
    stage: PaymentStage,
    record: PaymentRecord | undefined,
    noteValue: string,
    onNoteChange: (val: string) => void
  ) => {
    const title = stage === "dp" ? "Verifikasi Pembayaran DP (50%)" : "Verifikasi Pelunasan";
    const isVerified = isPaymentVerified(order, stage);

    return (
      <div className="rounded-2xl border border-cocoa/14 bg-ivory p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-cocoa">{title}</p>
          <StatusBadge
            label={
              isVerified
                ? "Terverifikasi"
                : record?.verificationStatus === "menunggu_verifikasi_admin"
                  ? "Menunggu Verifikasi"
                  : record?.verificationStatus === "ditolak"
                    ? "Ditolak"
                    : "Belum Unggah"
            }
            tone={
              isVerified
                ? "success"
                : record?.verificationStatus === "menunggu_verifikasi_admin"
                  ? "info"
                  : record?.verificationStatus === "ditolak"
                    ? "danger"
                    : "neutral"
            }
          />
        </div>

        {!record || !record.proofFileName ? (
          <p className="mt-2.5 text-xs text-muted">
            Pelanggan belum mengunggah bukti pembayaran untuk tahap ini.
          </p>
        ) : (
          <div className="mt-3 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-cocoa/10 bg-cream/45 px-3 py-2">
              <span className="flex items-center gap-1.5 font-medium text-espresso">
                <FileTextIcon className="h-3.5 w-3.5 text-cocoa" />
                {record.proofFileName}
                {record.proofSize ? ` (${formatFileSize(record.proofSize)})` : ""}
              </span>
              <span className="text-muted">
                Tagihan: <strong className="text-espresso">{formatRupiah(record.totalAmount)}</strong>
              </span>
            </div>

            {record.proofUploadedAt ? (
              <p className="text-muted">Diunggah: {formatDateTimeId(record.proofUploadedAt)}</p>
            ) : null}

            {record.customerNote ? (
              <p className="text-muted">
                <strong className="text-espresso">Catatan pelanggan:</strong> {record.customerNote}
              </p>
            ) : null}

            {record.proofPreviewDataUrl ? (
              record.proofMimeType === "application/pdf" ? (
                <div>
                  <a
                    className="inline-flex items-center gap-1.5 rounded-full border border-cocoa/25 bg-cream/60 px-3.5 py-1.5 font-medium text-espresso transition-colors hover:border-espresso"
                    href={record.proofPreviewDataUrl}
                    rel="noreferrer"
                    target="_blank"
                  >
                    <FileTextIcon className="h-3.5 w-3.5 text-cocoa" />
                    Buka Dokumen PDF Bukti Bayar
                  </a>
                </div>
              ) : (
                <div className="overflow-hidden rounded-xl border border-cocoa/12 bg-cream/30 p-2">
                  <img
                    alt={`Bukti ${stage} ${record.proofFileName}`}
                    className="mx-auto max-h-44 rounded-lg object-contain"
                    src={record.proofPreviewDataUrl}
                  />
                </div>
              )
            ) : null}

            {record.verificationStatus === "menunggu_verifikasi_admin" ? (
              <div className="space-y-2.5 pt-1">
                <input
                  className="w-full rounded-xl border border-cocoa/20 bg-ivory px-3 py-2 text-xs text-espresso placeholder:text-muted/65 focus:border-cocoa focus:outline-none"
                  onChange={(event) => onNoteChange(event.target.value)}
                  placeholder="Catatan verifikasi (wajib diisi jika menolak bukti)"
                  type="text"
                  value={noteValue}
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    className="inline-flex items-center gap-1.5 rounded-full bg-espresso px-4 py-2 text-xs font-medium text-ivory transition-colors hover:bg-cocoa disabled:opacity-60"
                    disabled={isActionBusy}
                    onClick={() =>
                      void executeAdminAction(
                        order.id,
                        {
                          action: "verify_payment",
                          stage,
                          decision: "approve",
                          adminNote: noteValue,
                        },
                        stage === "dp"
                          ? "DP 50% terverifikasi. Pesanan kini dapat masuk tahap produksi."
                          : "Pelunasan terverifikasi. Pesanan kini siap dikirim atau diambil."
                      )
                    }
                    type="button"
                  >
                    <CheckIcon className="h-3.5 w-3.5" />
                    Verifikasi Pembayaran
                  </button>
                  <button
                    className="rounded-full border border-red-800/30 bg-red-50 px-4 py-2 text-xs font-medium text-red-900 transition-colors hover:bg-red-100 disabled:opacity-60"
                    disabled={isActionBusy}
                    onClick={() =>
                      void executeAdminAction(
                        order.id,
                        {
                          action: "verify_payment",
                          stage,
                          decision: "reject",
                          adminNote: noteValue,
                        },
                        `Bukti ${stage === "dp" ? "DP" : "pelunasan"} ditolak dan pelanggan diminta mengunggah ulang.`
                      )
                    }
                    type="button"
                  >
                    Tolak Bukti
                  </button>
                </div>
              </div>
            ) : record.verifiedAt ? (
              <p className="text-muted">
                Diputuskan admin pada {formatDateTimeId(record.verifiedAt)}
                {record.adminNote ? ` · ${record.adminNote}` : ""}
              </p>
            ) : null}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="shell py-6 sm:py-8">
      {/* Header Halaman Pesanan */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.24em] text-cocoa">
            Manajemen Pesanan Pelanggan
          </p>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted">
            Periksa pengajuan pesanan masuk, lakukan pemeriksaan desain, jadwal, serta tentukan
            penawaran harga untuk dikirimkan kepada pelanggan.
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-3">
          <button
            className={buttonClass("outline")}
            disabled={orders.length === 0}
            onClick={() => {
              const csv = buildOrdersCsv(orders);
              const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
              const url = URL.createObjectURL(blob);
              const link = document.createElement("a");
              link.href = url;
              link.download = `celmira-pesanan-${new Date().toISOString().slice(0, 10)}.csv`;
              document.body.appendChild(link);
              link.click();
              link.remove();
              URL.revokeObjectURL(url);
              setFeedback(`Berhasil mengekspor ${orders.length} pesanan ke file CSV.`);
            }}
            type="button"
          >
            <FileTextIcon className="h-4 w-4" />
            Ekspor CSV ({orders.length})
          </button>
          <Link className={buttonClass("solid")} href="/track">
            Buka Halaman Lacak
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* Ringkasan Pesanan dalam Bentuk Diagram */}
      <div className="mt-6">
        <AdminOrderCharts
          activeStatusFilter={chartStatusFilter}
          onSelectStatusFilter={(status) => {
            setChartStatusFilter(status);
            if (status !== "all") {
              setFilter("all");
            }
          }}
          orders={orders}
        />
      </div>

      {/* Pengaturan QRIS Resmi (Opsional, dikelola admin, tanpa QRIS palsu) */}
      {showQrisPanel ? (
        <section className="mt-6 rounded-[1.75rem] border border-cocoa/18 bg-cream/55 p-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-cocoa/12 pb-4">
            <div>
              <h2 className="font-[family-name:var(--font-display)] text-xl text-espresso">
                Konfigurasi QRIS &amp; Pembayaran Resmi
              </h2>
              <p className="mt-1 text-xs text-muted">
                Unggah gambar QRIS resmi milik Celmira Boutique. Jika belum diunggah, invoice
                pelanggan menampilkan status &ldquo;QRIS resmi belum tersedia&rdquo;.
              </p>
            </div>
            <StatusBadge
              label={paymentConfig.qrisImageDataUrl ? "QRIS Resmi Aktif" : "QRIS Belum Tersedia"}
              tone={paymentConfig.qrisImageDataUrl ? "success" : "warning"}
            />
          </div>

          <div className="mt-5 grid gap-6 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-5">
              {paymentConfig.qrisImageDataUrl ? (
                <div className="rounded-2xl border border-cocoa/15 bg-ivory p-4 text-center">
                  <img
                    alt="QRIS resmi Celmira Boutique"
                    className="mx-auto max-h-56 rounded-xl object-contain"
                    src={paymentConfig.qrisImageDataUrl}
                  />
                  <p className="mt-2 text-xs text-muted">
                    {paymentConfig.qrisFileName || "QRIS Resmi"} · Diperbarui{" "}
                    {formatDateTimeId(paymentConfig.qrisUpdatedAt)}
                  </p>
                  <button
                    className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-red-800/25 bg-red-50 px-3.5 py-1.5 text-xs font-medium text-red-900 hover:bg-red-100 disabled:opacity-60"
                    disabled={isQrisBusy}
                    onClick={() => void handleClearQris()}
                    type="button"
                  >
                    <TrashIcon className="h-3.5 w-3.5" />
                    Hapus QRIS
                  </button>
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-cocoa/30 bg-ivory p-6 text-center text-xs text-muted">
                  Belum ada gambar QRIS resmi yang diunggah admin.
                </div>
              )}

              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-full border border-cocoa/25 bg-ivory px-4 py-2.5 text-xs font-medium text-espresso transition-colors hover:border-espresso">
                <UploadIcon className="h-4 w-4 text-cocoa" />
                Unggah / Ganti Gambar QRIS Resmi
                <input
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={handleQrisUpload}
                  type="file"
                />
              </label>

              {qrisError ? <p className="text-xs font-medium text-red-800">{qrisError}</p> : null}
            </div>

            <div className="space-y-4 lg:col-span-7">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    className="block text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-cocoa"
                    htmlFor="admin-merchant-name"
                  >
                    Nama Merchant Resmi QRIS
                  </label>
                  <input
                    className="mt-1.5 w-full rounded-xl border border-cocoa/20 bg-ivory px-3.5 py-2.5 text-sm text-espresso focus:border-cocoa focus:outline-none"
                    id="admin-merchant-name"
                    onChange={(event) => setMerchantNameInput(event.target.value)}
                    placeholder="Contoh: Celmira Boutique Yogyakarta"
                    type="text"
                    value={merchantNameInput}
                  />
                </div>
                <div>
                  <label
                    className="block text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-cocoa"
                    htmlFor="admin-dp-hours"
                  >
                    Batas Waktu Pembayaran DP (Jam)
                  </label>
                  <input
                    className="mt-1.5 w-full rounded-xl border border-cocoa/20 bg-ivory px-3.5 py-2.5 text-sm text-espresso focus:border-cocoa focus:outline-none"
                    id="admin-dp-hours"
                    max={168}
                    min={1}
                    onChange={(event) => setDpHoursInput(event.target.value)}
                    type="number"
                    value={dpHoursInput}
                  />
                </div>
              </div>

              <div>
                <label
                  className="block text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-cocoa"
                  htmlFor="admin-payment-instructions"
                >
                  Instruksi Pembayaran untuk Pelanggan
                </label>
                <textarea
                  className="mt-1.5 w-full rounded-xl border border-cocoa/20 bg-ivory px-3.5 py-2.5 text-sm text-espresso focus:border-cocoa focus:outline-none"
                  id="admin-payment-instructions"
                  onChange={(event) => setInstructionsInput(event.target.value)}
                  rows={3}
                  value={instructionsInput}
                />
              </div>

              <div className="flex justify-end">
                <button
                  className={buttonClass("solid")}
                  disabled={isQrisBusy}
                  onClick={() => void handleSavePaymentSettings()}
                  type="button"
                >
                  {isQrisBusy ? "Menyimpan..." : "Simpan Pengaturan Pembayaran"}
                </button>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {/* Ringkasan KPI */}
      <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-cocoa/14 bg-cream/55 p-4">
          <p className="text-[0.625rem] font-semibold uppercase tracking-[0.16em] text-cocoa">
            Total Pesanan Masuk
          </p>
          <p className="mt-1 font-[family-name:var(--font-display)] text-2xl text-espresso">
            {hydrated ? kpis.total : "—"}
          </p>
          <p className="mt-0.5 text-[0.6875rem] text-muted">
            {kpis.needsQuote} menunggu penawaran harga
          </p>
        </div>

        <div className="rounded-2xl border border-cocoa/14 bg-cream/55 p-4">
          <p className="text-[0.625rem] font-semibold uppercase tracking-[0.16em] text-cocoa">
            Menunggu Verifikasi Bayar
          </p>
          <p className="mt-1 font-[family-name:var(--font-display)] text-2xl text-espresso">
            {hydrated ? kpis.needsVerify : "—"}
          </p>
          <p className="mt-0.5 text-[0.6875rem] text-muted">Bukti DP &amp; pelunasan masuk</p>
        </div>

        <div className="rounded-2xl border border-cocoa/14 bg-cream/55 p-4">
          <p className="text-[0.625rem] font-semibold uppercase tracking-[0.16em] text-cocoa">
            Sedang Diproduksi
          </p>
          <p className="mt-1 font-[family-name:var(--font-display)] text-2xl text-espresso">
            {hydrated ? kpis.inProduction : "—"}
          </p>
          <p className="mt-0.5 text-[0.6875rem] text-muted">DP sudah diverifikasi admin</p>
        </div>

        <div className="rounded-2xl border border-cocoa/14 bg-cream/55 p-4">
          <p className="text-[0.625rem] font-semibold uppercase tracking-[0.16em] text-cocoa">
            Perlu Tinjauan Tenggat
          </p>
          <p className="mt-1 font-[family-name:var(--font-display)] text-2xl text-espresso">
            {hydrated ? kpis.needsAttention : "—"}
          </p>
          <p className="mt-0.5 text-[0.6875rem] text-muted">DP lewat 24 jam tanpa bukti</p>
        </div>
      </div>

      {/* Feedback global */}
      {feedback ? (
        <div className="mt-5 rounded-2xl border border-emerald-800/20 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900">
          {feedback}
        </div>
      ) : null}
      {errorMessage ? (
        <div className="mt-5 rounded-2xl border border-red-800/20 bg-red-50 px-4 py-3 text-xs font-medium text-red-900">
          {errorMessage}
        </div>
      ) : null}

      {/* Layout Utama: Daftar Pesanan + Panel Pengelolaan Detail */}
      <div className="mt-7 grid gap-7 lg:grid-cols-12">
        {/* Sidebar Daftar Pesanan */}
        <aside className="space-y-4 lg:col-span-4">
          <div className="rounded-[1.75rem] border border-cocoa/14 bg-cream/45 p-5">
            <div className="relative">
              <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                className="w-full rounded-full border border-cocoa/20 bg-ivory py-2.5 pl-10 pr-4 text-xs text-espresso placeholder:text-muted/65 focus:border-cocoa focus:outline-none"
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Cari kode pesanan, pelanggan, kategori..."
                type="text"
                value={searchQuery}
              />
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {(
                [
                  { id: "all", label: "Semua" },
                  { id: "pengajuan", label: "Pengajuan" },
                  { id: "penawaran", label: "Penawaran" },
                  { id: "pembayaran", label: "Pembayaran" },
                  { id: "proses", label: "Proses" },
                  { id: "pengiriman", label: "Pengiriman" },
                  { id: "selesai", label: "Selesai" },
                ] as const
              ).map((tab) => (
                <button
                  className={`rounded-full px-3 py-1 text-[0.6875rem] font-medium transition-colors ${
                    filter === tab.id
                      ? "bg-espresso text-ivory"
                      : "border border-cocoa/15 bg-ivory text-muted hover:text-espresso"
                  }`}
                  key={tab.id}
                  onClick={() => setFilter(tab.id)}
                  type="button"
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {!hydrated ? (
              <p className="mt-5 text-xs text-muted">Memuat pesanan...</p>
            ) : filteredOrders.length === 0 ? (
              <div className="mt-5 rounded-2xl border border-cocoa/12 bg-ivory p-5 text-center text-xs leading-relaxed text-muted">
                <p className="font-medium text-espresso">Belum ada pesanan yang sesuai.</p>
                <p className="mt-1">
                  Pesanan yang diajukan melalui halaman Booking Flow akan otomatis muncul di sini.
                </p>
                <Link className="link-underline mt-3" href="/orders">
                  Buka Booking Flow
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ) : (
              <ul className="mt-4 max-h-[680px] space-y-2.5 overflow-y-auto pr-1">
                {filteredOrders.map((order) => {
                  const journey = getOrderJourney(order);
                  const isSelected = order.id === selectedOrderId;
                  return (
                    <li key={order.id}>
                      <button
                        className={`w-full rounded-2xl border p-4 text-left transition-colors ${
                          isSelected
                            ? "border-espresso/45 bg-ivory shadow-sm"
                            : "border-cocoa/12 bg-ivory/70 hover:border-cocoa/35 hover:bg-ivory"
                        }`}
                        onClick={() => {
                          setSelectedOrderId(order.id);
                          setFeedback(null);
                          setErrorMessage(null);
                        }}
                        type="button"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-mono text-xs font-semibold text-espresso">
                            {order.orderCode}
                          </span>
                          <StatusBadge
                            label={journey.subStatus || journey.stageLabel}
                            tone={journey.tone}
                          />
                        </div>
                        <p className="mt-2 truncate text-sm font-medium text-espresso">
                          {order.designTitle}
                        </p>
                        <p className="mt-0.5 text-xs text-muted">
                          {order.customer.fullName} · {order.categoryName}
                        </p>
                        <div className="mt-2 flex items-center justify-between text-[0.6875rem] text-muted">
                          <span>{getProductionStageMeta(order.productionStage).shortLabel}</span>
                          <span>{formatRupiah(order.invoice.tailoringFee)}</span>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </aside>

        {/* Detail & Aksi Pengelolaan Pesanan Terpilih */}
        <div className="space-y-6 lg:col-span-8">
          {!selectedOrder ? (
            <div className="rounded-[1.75rem] border border-cocoa/14 bg-cream/40 p-8 text-center">
              <h2 className="font-[family-name:var(--font-display)] text-2xl text-espresso">
                Pilih pesanan untuk dikelola
              </h2>
              <p className="mt-2 text-sm text-muted">
                Klik salah satu pesanan pada daftar di samping, atau ajukan pesanan baru di{" "}
                <Link className="underline" href="/orders">
                  /orders
                </Link>{" "}
                untuk menguji alur penawaran, pembayaran DP/pelunasan, dan tracking.
              </p>
            </div>
          ) : (
            <>
              {/* 1. Ringkasan Pesanan Masuk */}
              <section className="rounded-[1.75rem] border border-cocoa/16 bg-cream/55 p-6">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-cocoa/12 pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-cocoa">
                        {selectedOrder.orderCode}
                      </span>
                      <span className="rounded-full border border-cocoa/20 bg-ivory px-2.5 py-0.5 font-mono text-[0.6875rem] text-espresso">
                        Akses: {selectedOrder.trackingAccessCode}
                      </span>
                    </div>
                    <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl text-espresso">
                      {selectedOrder.designTitle}
                    </h2>
                    <p className="mt-0.5 text-xs text-muted">
                      {selectedOrder.categoryName} · Dipesan{" "}
                      {formatDateTimeId(selectedOrder.createdAt)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge
                      label={ORDER_STATUS_META[selectedOrder.status].label}
                      tone={ORDER_STATUS_META[selectedOrder.status].tone}
                    />
                    <StatusBadge
                      label={getPaymentSummaryBadge(selectedOrder).label}
                      tone={getPaymentSummaryBadge(selectedOrder).tone}
                    />
                    {onOpenOrderChat ? (
                      <button
                        className="no-print inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-cocoa/25 bg-ivory px-3 py-1 text-[0.6875rem] font-medium text-espresso transition-colors hover:border-espresso"
                        onClick={() =>
                          onOpenOrderChat(
                            selectedOrder.orderCode,
                            orderContext?.linkedThreads[0]?.id
                          )
                        }
                        type="button"
                      >
                        <ChatIcon className="h-3.5 w-3.5" />
                        Buka Chat Pesanan
                      </button>
                    ) : null}
                    <button
                      className="no-print inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-cocoa/25 bg-ivory px-3 py-1 text-[0.6875rem] font-medium text-espresso transition-colors hover:border-espresso"
                      onClick={() => {
                        const origin =
                          typeof window !== "undefined" ? window.location.origin : undefined;
                        const msg = buildOrderWhatsAppUpdateMessage(selectedOrder, origin);
                        void navigator.clipboard
                          ?.writeText(msg)
                          .then(() =>
                            setFeedback(
                              `Template pesan update WhatsApp untuk ${selectedOrder.orderCode} berhasil disalin.`
                            )
                          )
                          .catch(() =>
                            setErrorMessage("Browser membatasi akses salin otomatis ke clipboard.")
                          );
                      }}
                      type="button"
                    >
                      Salin Update WA
                    </button>
                    {(() => {
                      const origin =
                        typeof window !== "undefined" ? window.location.origin : undefined;
                      const waUrl = buildWhatsAppChatUrl(
                        selectedOrder.customer.whatsapp,
                        buildOrderWhatsAppUpdateMessage(selectedOrder, origin)
                      );
                      return waUrl ? (
                        <a
                          className="no-print inline-flex items-center gap-1.5 rounded-full border border-cocoa/25 bg-ivory px-3 py-1 text-[0.6875rem] font-medium text-espresso transition-colors hover:border-espresso"
                          href={waUrl}
                          rel="noreferrer"
                          target="_blank"
                        >
                          Kirim ke WA
                        </a>
                      ) : null;
                    })()}
                    <button
                      className="no-print inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-cocoa/25 bg-ivory px-3 py-1 text-[0.6875rem] font-medium text-espresso transition-colors hover:border-espresso"
                      onClick={() => window.print()}
                      type="button"
                    >
                      <FileTextIcon className="h-3.5 w-3.5" />
                      Cetak Nota
                    </button>
                  </div>

                {/* Ringkasan Pesanan Pelanggan (Format Serupa Tahap 5 Pelanggan) */}
                <div className="mt-5 rounded-2xl border border-cocoa/16 bg-ivory p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cocoa/12 pb-3">
                    <div>
                      <p className="text-[0.625rem] font-semibold uppercase tracking-[0.2em] text-cocoa">
                        Catatan Pesanan
                      </p>
                      <h3 className="mt-0.5 font-[family-name:var(--font-display)] text-lg text-espresso">
                        Ringkasan
                      </h3>
                    </div>
                    <span className="rounded-full border border-cocoa/20 bg-cream px-3 py-1 text-[0.6875rem] font-medium text-cocoa">
                      {selectedOrder.orderCode}
                    </span>
                  </div>

                  <div className="mt-3 divide-y divide-cocoa/10 text-xs">
                    {[
                      { key: "kategori", label: "Kategori", value: selectedOrder.categoryName || "-" },
                      { key: "desain", label: "Desain", value: selectedOrder.designTitle || "-" },
                      {
                        key: "identitas",
                        label: "Identitas",
                        value: `${selectedOrder.customer.fullName} · ${selectedOrder.customer.whatsapp}`,
                      },
                      {
                        key: "pengiriman",
                        label: "Pengiriman",
                        value:
                          selectedOrder.delivery.method === "pickup"
                            ? "Pick Up (Ambil di Butik Celmira)"
                            : `Delivery · ${selectedOrder.delivery.recipientName || "Kirim ke alamat"}`,
                      },
                      {
                        key: "target_selesai",
                        label: "Target Selesai",
                        value: selectedOrder.estimatedCompletionDate
                          ? formatDateOnlyId(selectedOrder.estimatedCompletionDate)
                          : "Belum ditentukan",
                      },
                    ].map((row) => {
                      const state = rowDecisions[row.key] ?? { decision: "setuju", saran: "" };
                      return (
                        <div className="py-3" key={row.key}>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <span className="block text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-cocoa">
                                {row.label}
                              </span>
                              <span className="mt-0.5 block font-medium text-espresso">
                                {row.value}
                              </span>
                            </div>
                            <div className="flex shrink-0 items-center gap-1.5">
                              <button
                                className={`rounded-full px-3 py-1 text-[0.6875rem] font-semibold transition-colors ${
                                  state.decision === "setuju"
                                    ? "bg-emerald-800 text-ivory"
                                    : "border border-cocoa/25 bg-cream/60 text-espresso hover:border-emerald-700"
                                }`}
                                onClick={() =>
                                  setRowDecisions((prev) => ({
                                    ...prev,
                                    [row.key]: { ...state, decision: "setuju" },
                                  }))
                                }
                                type="button"
                              >
                                Setuju
                              </button>
                              <button
                                className={`rounded-full px-3 py-1 text-[0.6875rem] font-semibold transition-colors ${
                                  state.decision === "tidak_setuju"
                                    ? "bg-red-800 text-ivory"
                                    : "border border-cocoa/25 bg-cream/60 text-espresso hover:border-red-700"
                                }`}
                                onClick={() =>
                                  setRowDecisions((prev) => ({
                                    ...prev,
                                    [row.key]: { ...state, decision: "tidak_setuju" },
                                  }))
                                }
                                type="button"
                              >
                                Tidak Setuju
                              </button>
                            </div>
                          </div>

                          {state.decision === "tidak_setuju" ? (
                            <div className="mt-2.5 flex items-center gap-2">
                              <label
                                className="shrink-0 text-[0.6875rem] font-semibold text-red-900"
                                htmlFor={`saran-${row.key}`}
                              >
                                Saran:
                              </label>
                              <input
                                className="w-full rounded-lg border border-red-800/25 bg-red-50/40 px-3 py-1.5 text-xs text-espresso focus:border-red-800 focus:outline-none"
                                id={`saran-${row.key}`}
                                onChange={(event) =>
                                  setRowDecisions((prev) => ({
                                    ...prev,
                                    [row.key]: { ...state, saran: event.target.value },
                                  }))
                                }
                                placeholder={`Tulis saran untuk ${row.label.toLowerCase()}...`}
                                type="text"
                                value={state.saran}
                              />
                            </div>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                </div>
                </div>

                <dl className="mt-4 grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-3">
                  <div className="rounded-xl border border-cocoa/10 bg-ivory p-3.5">
                    <dt className="uppercase tracking-[0.12em] text-muted">Pelanggan</dt>
                    <dd className="mt-1 font-medium text-espresso">
                      {selectedOrder.customer.fullName}
                    </dd>
                    <dd className="text-muted">{selectedOrder.customer.whatsapp}</dd>
                    {selectedOrder.customer.alternativeContact ? (
                      <dd className="text-muted">
                        {selectedOrder.customer.alternativeContactType
                          ? `${selectedOrder.customer.alternativeContactType}: `
                          : "Kontak alt: "}
                        {selectedOrder.customer.alternativeContact}
                      </dd>
                    ) : null}
                    {selectedOrder.customer.email ? (
                      <dd className="text-muted">{selectedOrder.customer.email}</dd>
                    ) : null}
                  </div>

                  <div className="rounded-xl border border-cocoa/10 bg-ivory p-3.5">
                    <dt className="uppercase tracking-[0.12em] text-muted">Serah Terima</dt>
                    <dd className="mt-1 font-medium text-espresso">
                      {selectedOrder.delivery.method === "shipping"
                        ? "Delivery (Kirim ke Alamat)"
                        : "Pick Up (Ambil Langsung di Butik)"}
                    </dd>
                    {selectedOrder.delivery.method === "shipping" ? (
                      <>
                        {selectedOrder.delivery.recipientName || selectedOrder.delivery.recipientPhone ? (
                          <dd className="text-muted">
                            Penerima:{" "}
                            {[
                              selectedOrder.delivery.recipientName,
                              selectedOrder.delivery.recipientPhone,
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </dd>
                        ) : null}
                        <dd className="text-muted">
                          {selectedOrder.delivery.addressLine ||
                            `${selectedOrder.delivery.city}${selectedOrder.delivery.postalCode ? ` ${selectedOrder.delivery.postalCode}` : ""}`}
                        </dd>
                        {selectedOrder.delivery.mapLat !== undefined &&
                        selectedOrder.delivery.mapLng !== undefined ? (
                          <dd className="text-[0.6875rem] text-muted">
                            Titik Peta: {selectedOrder.delivery.mapLat.toFixed(4)},{" "}
                            {selectedOrder.delivery.mapLng.toFixed(4)}
                          </dd>
                        ) : null}
                      </>
                    ) : (
                      <dd className="text-muted">Biaya pengiriman: Rp 0</dd>
                    )}
                    {selectedOrder.delivery.settlementMethod ? (
                      <dd className="mt-1 font-medium text-espresso">
                        Pelunasan: {selectedOrder.delivery.settlementMethod}
                      </dd>
                    ) : null}
                  </div>

                  <div className="rounded-xl border border-cocoa/10 bg-ivory p-3.5">
                    <dt className="uppercase tracking-[0.12em] text-muted">Spesifikasi &amp; Target</dt>
                    <dd className="mt-1 font-medium text-espresso">
                      {selectedOrder.specifications.fabric} ·{" "}
                      {selectedOrder.specifications.colorName}
                    </dd>
                    <dd className="text-muted">
                      Target pelanggan: {formatDateOnlyId(selectedOrder.targetDate)}
                    </dd>
                  </div>
                </dl>

                {/* Detail Desain, Referensi Visual (R2), & Snapshot Ukuran Terkunci */}
                <div className="mt-5 grid gap-4 border-t border-cocoa/12 pt-5 lg:grid-cols-2">
                  {/* Panel Desain & Spesifikasi */}
                  <div className="rounded-2xl border border-cocoa/12 bg-ivory p-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cocoa/10 pb-2.5">
                      <div>
                        <p className="text-[0.625rem] font-semibold uppercase tracking-[0.16em] text-cocoa">
                          Desain Pilihan Pelanggan
                        </p>
                        <p className="mt-0.5 text-sm font-semibold text-espresso">
                          {selectedOrder.designTitle}
                          {selectedOrder.designModelName
                            ? ` (${selectedOrder.designModelName})`
                            : ""}
                        </p>
                      </div>
                      <span className="rounded-full border border-cocoa/20 bg-cream px-2.5 py-0.5 text-[0.625rem] font-medium uppercase tracking-[0.12em] text-cocoa">
                        {selectedOrder.designSource === "design-studio"
                          ? "Design Studio"
                          : selectedOrder.designSource === "celmira"
                            ? "Desain Celmira"
                            : "Upload Custom"}
                      </span>
                    </div>

                    <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2">
                      <div>
                        <dt className="text-[0.625rem] uppercase tracking-[0.12em] text-muted">
                          Bahan
                        </dt>
                        <dd className="font-medium text-espresso">
                          {selectedOrder.specifications.fabric}
                          {selectedOrder.specifications.customFabricNote
                            ? ` (${selectedOrder.specifications.customFabricNote})`
                            : ""}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[0.625rem] uppercase tracking-[0.12em] text-muted">
                          Warna
                        </dt>
                        <dd className="flex flex-wrap items-center gap-1.5 font-medium text-espresso">
                          {selectedOrder.specifications.selectedColors &&
                          selectedOrder.specifications.selectedColors.length > 0 ? (
                            selectedOrder.specifications.selectedColors.map((col, idx) => (
                              <span
                                className="inline-flex items-center gap-1"
                                key={`${col.hex}-${idx}`}
                              >
                                {idx > 0 ? <span className="opacity-70">+</span> : null}
                                <span
                                  className="inline-block h-3.5 w-3.5 shrink-0 rounded-full border border-cocoa/25"
                                  style={{ backgroundColor: col.hex }}
                                />
                                <span>{col.name}</span>
                              </span>
                            ))
                          ) : (
                            <>
                              <span
                                className="inline-block h-3.5 w-3.5 shrink-0 rounded-full border border-cocoa/25"
                                style={{ backgroundColor: selectedOrder.specifications.colorHex }}
                              />
                              {selectedOrder.specifications.colorName}
                            </>
                          )}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[0.625rem] uppercase tracking-[0.12em] text-muted">
                          Lengan &amp; Kerah
                        </dt>
                        <dd className="text-espresso">
                          {selectedOrder.specifications.sleeveStyle} ·{" "}
                          {selectedOrder.specifications.collarStyle}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[0.625rem] uppercase tracking-[0.12em] text-muted">
                          Panjang
                        </dt>
                        <dd className="text-espresso">
                          {selectedOrder.specifications.lengthOption}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[0.625rem] uppercase tracking-[0.12em] text-muted">
                          Renda &amp; Bordir
                        </dt>
                        <dd className="text-espresso">
                          {selectedOrder.specifications.laceDetail} ·{" "}
                          {selectedOrder.specifications.embroideryDetail}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[0.625rem] uppercase tracking-[0.12em] text-muted">
                          Kancing &amp; Resleting
                        </dt>
                        <dd className="text-espresso">
                          {selectedOrder.specifications.buttonStyle} ·{" "}
                          {selectedOrder.specifications.zipperStyle}
                        </dd>
                      </div>
                    </dl>

                    {selectedOrder.specifications.notes ? (
                      <p className="mt-3 rounded-xl bg-cream/60 p-2.5 text-espresso">
                        <span className="font-semibold text-cocoa">Catatan desain: </span>
                        {selectedOrder.specifications.notes}
                      </p>
                    ) : null}

                    {/* Referensi Visual / Lampiran R2 */}
                    <div className="mt-3 border-t border-cocoa/10 pt-3">
                      <p className="text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-cocoa">
                        Lampiran Referensi ({selectedOrder.attachments.length})
                      </p>
                      {selectedOrder.attachments.length === 0 ? (
                        <p className="mt-1 text-muted">Tidak ada lampiran visual.</p>
                      ) : (
                        <div className="mt-2 grid gap-2 sm:grid-cols-2">
                          {selectedOrder.attachments.map((att) => {
                            const src = att.url ?? att.previewDataUrl;
                            return (
                              <div
                                className="flex items-center gap-2.5 rounded-xl border border-cocoa/12 bg-cream/40 p-2"
                                key={att.id}
                              >
                                {att.kind === "image" && src ? (
                                  <a
                                    className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-cocoa/15 bg-ivory"
                                    href={src}
                                    rel="noreferrer"
                                    target="_blank"
                                  >
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                      alt={att.name}
                                      className="h-full w-full object-cover"
                                      src={src}
                                    />
                                  </a>
                                ) : (
                                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-cocoa/15 bg-ivory text-cocoa">
                                    <FileTextIcon className="h-5 w-5" />
                                  </span>
                                )}
                                <div className="min-w-0 flex-1">
                                  <p className="truncate font-medium text-espresso">{att.name}</p>
                                  <p className="text-[0.625rem] text-muted">
                                    {formatFileSize(att.size)}
                                  </p>
                                  {src ? (
                                    <a
                                      className="text-[0.6875rem] font-medium text-cocoa underline underline-offset-2 hover:text-espresso"
                                      href={src}
                                      rel="noreferrer"
                                      target="_blank"
                                    >
                                      Buka file
                                    </a>
                                  ) : null}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Panel Snapshot Ukuran Pesanan */}
                  <div className="rounded-2xl border border-cocoa/12 bg-ivory p-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cocoa/10 pb-2.5">
                      <div>
                        <p className="text-[0.625rem] font-semibold uppercase tracking-[0.16em] text-cocoa">
                          Snapshot Ukuran Pesanan
                        </p>
                        <p className="mt-0.5 text-sm font-semibold text-espresso">
                          {selectedOrder.measurements.mode === "sample_garment"
                            ? "Replikasi Baju Contoh"
                            : selectedOrder.measurements.mode === "profile"
                              ? selectedOrder.measurements.profileName || "Profil Measurement Studio"
                              : "Input Ukuran Manual"}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full border border-cocoa/20 bg-cream px-2.5 py-0.5 text-[0.625rem] font-medium text-cocoa">
                        <LockIcon className="h-3 w-3" />
                        Terkunci saat order
                      </span>
                    </div>

                    {selectedOrder.measurements.mode === "sample_garment" ? (
                      <p className="mt-3 leading-relaxed text-espresso">
                        {selectedOrder.measurements.sampleGarmentNote ||
                          "Pelanggan memilih metode replikasi baju contoh."}
                      </p>
                    ) : (
                      <>
                        {selectedOrder.measurements.templateId ? (
                          <p className="mt-2.5 text-[0.6875rem] text-muted">
                            Template:{" "}
                            <strong className="text-espresso">
                              {
                                getMeasurementTemplateById(selectedOrder.measurements.templateId)
                                  .name
                              }
                            </strong>
                          </p>
                        ) : null}
                        <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                          {(
                            [
                              ["Lingkar badan", selectedOrder.measurements.values.bust],
                              ["Lingkar pinggang", selectedOrder.measurements.values.waist],
                              ["Lingkar panggul", selectedOrder.measurements.values.hip],
                              ["Lebar bahu", selectedOrder.measurements.values.shoulderWidth],
                              ["Panjang lengan", selectedOrder.measurements.values.sleeveLength],
                              ["Panjang busana", selectedOrder.measurements.values.garmentLength],
                              ["Lingkar leher", selectedOrder.measurements.values.neckCircumference],
                              ...(selectedOrder.measurements.templateId &&
                              selectedOrder.measurements.extraValues
                                ? getMeasurementTemplateById(selectedOrder.measurements.templateId)
                                    .fields.filter((f) => f.storageTarget === "extra")
                                    .map((f): [string, string] => [
                                      f.shortLabel,
                                      selectedOrder.measurements.extraValues?.[f.key] ?? "",
                                    ])
                                : []),
                            ] as Array<[string, string]>
                          )
                            .filter(([, val]) => typeof val === "string" && val.trim().length > 0)
                            .map(([label, val]) => (
                              <div
                                className="rounded-xl border border-cocoa/10 bg-cream/45 px-2.5 py-2"
                                key={label}
                              >
                                <dt className="text-[0.625rem] uppercase tracking-[0.1em] text-muted">
                                  {label}
                                </dt>
                                <dd className="mt-0.5 font-semibold text-espresso">{val} cm</dd>
                              </div>
                            ))}
                        </dl>
                      </>
                    )}

                    {selectedOrder.measurements.fitPreferenceNote ? (
                      <p className="mt-3 rounded-xl bg-cream/60 p-2.5 text-espresso">
                        <span className="font-semibold text-cocoa">Preferensi fitting: </span>
                        {selectedOrder.measurements.fitPreferenceNote}
                      </p>
                    ) : null}
                  </div>
                </div>

                {/* Konteks Pelanggan Terintegrasi & Percakapan Chat Terkait */}
                {orderContext && orderContext.orderId === selectedOrder.id ? (
                  <div
                    className="mt-5 grid gap-4 border-t border-cocoa/12 pt-5 lg:grid-cols-2"
                    data-testid="admin-integrated-customer-context"
                  >
                    <div className="rounded-2xl border border-cocoa/12 bg-ivory p-4 text-xs">
                      <p className="text-[0.625rem] font-semibold uppercase tracking-[0.16em] text-cocoa">
                        Riwayat Sesi Pelanggan
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        <span className="rounded-full border border-cocoa/15 bg-cream/65 px-3 py-1 font-medium text-espresso">
                          {orderContext.customerSummary.totalOrders} pesanan
                        </span>
                        <span className="rounded-full border border-cocoa/15 bg-cream/65 px-3 py-1 font-medium text-espresso">
                          {orderContext.customerSummary.totalDesigns} desain tersimpan
                        </span>
                        <span className="rounded-full border border-cocoa/15 bg-cream/65 px-3 py-1 font-medium text-espresso">
                          {orderContext.customerSummary.totalMeasurementProfiles} profil ukuran
                        </span>
                      </div>

                      {orderContext.relatedOrders.length > 0 ? (
                        <div className="mt-3 space-y-1.5 border-t border-cocoa/10 pt-2.5">
                          <p className="text-[0.625rem] font-semibold uppercase tracking-[0.12em] text-muted">
                            Pesanan Lain dari Pelanggan Ini
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {orderContext.relatedOrders.map((rel) => (
                              <button
                                className="cursor-pointer rounded-full border border-cocoa/20 bg-cream/40 px-2.5 py-1 text-[0.6875rem] font-medium text-espresso transition-colors hover:border-espresso hover:bg-cream"
                                key={rel.id}
                                onClick={() => setSelectedOrderId(rel.id)}
                                type="button"
                              >
                                <span className="font-mono">{rel.orderCode}</span> · {rel.designTitle}
                              </button>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <p className="mt-2.5 text-muted">
                          Ini adalah pesanan pertama yang tercatat pada sesi pelanggan ini.
                        </p>
                      )}
                    </div>

                    <div className="rounded-2xl border border-cocoa/12 bg-ivory p-4 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[0.625rem] font-semibold uppercase tracking-[0.16em] text-cocoa">
                          Percakapan Pelanggan Terkait ({orderContext.linkedThreads.length})
                        </p>
                        {onOpenOrderChat && orderContext.linkedThreads[0] ? (
                          <button
                            className="cursor-pointer text-[0.6875rem] font-medium text-espresso underline underline-offset-2 hover:text-cocoa"
                            onClick={() =>
                              onOpenOrderChat(
                                selectedOrder.orderCode,
                                orderContext.linkedThreads[0].id
                              )
                            }
                            type="button"
                          >
                            Buka di Inbox Chat
                          </button>
                        ) : null}
                      </div>

                      {orderContext.linkedThreads.length === 0 ? (
                        <p className="mt-2.5 text-muted">
                          Belum ada percakapan chat dari pelanggan ini.
                        </p>
                      ) : (
                        <div className="mt-2.5 space-y-2">
                          {orderContext.linkedThreads.slice(0, 3).map((thread) => (
                            <div
                              className="rounded-xl border border-cocoa/12 bg-cream/40 p-2.5"
                              key={thread.id}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <p className="truncate font-medium text-espresso">{thread.title}</p>
                                <div className="flex shrink-0 items-center gap-1.5">
                                  {thread.unreadByAdmin > 0 ? (
                                    <span className="rounded-full bg-espresso px-2 py-0.5 text-[0.625rem] font-semibold text-ivory">
                                      {thread.unreadByAdmin} baru
                                    </span>
                                  ) : null}
                                  {onOpenOrderChat ? (
                                    <button
                                      className="cursor-pointer rounded-full border border-cocoa/25 bg-ivory px-2.5 py-0.5 text-[0.625rem] font-medium text-espresso hover:border-espresso"
                                      onClick={() =>
                                        onOpenOrderChat(selectedOrder.orderCode, thread.id)
                                      }
                                      type="button"
                                    >
                                      Balas
                                    </button>
                                  ) : null}
                                </div>
                              </div>
                              {thread.recentMessages.length > 0 ? (
                                <p className="mt-1 line-clamp-2 text-[0.6875rem] text-muted">
                                  <span className="font-medium text-espresso">
                                    {thread.recentMessages[thread.recentMessages.length - 1].senderName}:
                                  </span>{" "}
                                  {thread.recentMessages[thread.recentMessages.length - 1].body ||
                                    `${thread.recentMessages[thread.recentMessages.length - 1].attachmentCount} lampiran gambar`}
                                </p>
                              ) : (
                                <p className="mt-1 text-[0.6875rem] text-muted">
                                  {thread.lastMessagePreview || "Belum ada pesan."}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ) : null}
              </section>

              {/* 2A. Pemeriksaan Desain */}
              <section className="rounded-[1.75rem] border border-cocoa/14 bg-cream/40 p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[0.625rem] font-semibold uppercase tracking-[0.2em] text-cocoa">
                      Pemeriksaan Desain
                    </p>
                    <h3 className="mt-1 font-[family-name:var(--font-display)] text-xl text-espresso">
                      Keputusan Desain Pelanggan
                    </h3>
                  </div>
                  <StatusBadge
                    label={
                      designDecision === "approved"
                        ? "Desain Disetujui"
                        : "Perlu Perbaikan Desain"
                    }
                    tone={designDecision === "approved" ? "success" : "danger"}
                  />
                </div>

                <div className="mt-4 rounded-2xl border border-cocoa/12 bg-ivory p-4 text-xs text-muted">
                  <p className="font-semibold text-espresso">
                    {selectedOrder.categoryName} · {selectedOrder.designTitle}
                  </p>
                  <p className="mt-1">
                    Kode Pesanan: {selectedOrder.orderCode}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap gap-2.5">
                  <button
                    className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                      designDecision === "approved"
                        ? "bg-emerald-800 text-ivory"
                        : "border border-cocoa/25 bg-ivory text-espresso hover:border-emerald-700"
                    }`}
                    onClick={() => setDesignDecision("approved")}
                    type="button"
                  >
                    Setujui Desain
                  </button>
                  <button
                    className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                      designDecision === "rejected"
                        ? "bg-red-800 text-ivory"
                        : "border border-cocoa/25 bg-ivory text-espresso hover:border-red-700"
                    }`}
                    onClick={() => setDesignDecision("rejected")}
                    type="button"
                  >
                    Tidak Setuju
                  </button>
                </div>

                <div className="mt-4">
                  <label
                    className="block text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-cocoa"
                    htmlFor="admin-design-note"
                  >
                    {designDecision === "approved"
                      ? "Catatan Desain (Opsional)"
                      : "Alasan & Rekomendasi Perbaikan Desain (Wajib)"}
                  </label>
                  <textarea
                    className="mt-1.5 w-full rounded-xl border border-cocoa/20 bg-ivory px-3.5 py-2.5 text-sm text-espresso focus:border-cocoa focus:outline-none"
                    id="admin-design-note"
                    onChange={(event) => setDesignNote(event.target.value)}
                    placeholder={
                      designDecision === "approved"
                        ? "Contoh: Detail kerah dan payet sesuai referensi."
                        : "Jelaskan bagian desain yang tidak dapat dipenuhi dan saran alternatifnya..."
                    }
                    rows={2}
                    value={designNote}
                  />
                </div>
              </section>

              {/* 2B. Pemeriksaan Jadwal Pesanan */}
              <section className="rounded-[1.75rem] border border-cocoa/14 bg-cream/40 p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[0.625rem] font-semibold uppercase tracking-[0.2em] text-cocoa">
                      Pemeriksaan Jadwal Pesanan
                    </p>
                    <h3 className="mt-1 font-[family-name:var(--font-display)] text-xl text-espresso">
                      Keputusan Estimasi Tanggal
                    </h3>
                  </div>
                  <StatusBadge
                    label={
                      scheduleDecision === "approved"
                        ? "Tanggal Disetujui"
                        : "Usulan Tanggal Alternatif"
                    }
                    tone={scheduleDecision === "approved" ? "success" : "warning"}
                  />
                </div>

                <p className="mt-3 text-xs text-muted">
                  Tanggal target saat ini:{" "}
                  <strong className="font-semibold text-espresso">
                    {selectedOrder.estimatedCompletionDate
                      ? formatDateOnlyId(selectedOrder.estimatedCompletionDate)
                      : "Belum ditentukan"}
                  </strong>
                </p>

                <div className="mt-4 flex flex-wrap gap-2.5">
                  <button
                    className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                      scheduleDecision === "approved"
                        ? "bg-emerald-800 text-ivory"
                        : "border border-cocoa/25 bg-ivory text-espresso hover:border-emerald-700"
                    }`}
                    onClick={() => setScheduleDecision("approved")}
                    type="button"
                  >
                    Setujui Tanggal
                  </button>
                  <button
                    className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                      scheduleDecision === "rejected"
                        ? "bg-amber-700 text-ivory"
                        : "border border-cocoa/25 bg-ivory text-espresso hover:border-amber-700"
                    }`}
                    onClick={() => setScheduleDecision("rejected")}
                    type="button"
                  >
                    Tidak Setuju
                  </button>
                </div>

                {scheduleDecision === "rejected" ? (
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        className="block text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-cocoa"
                        htmlFor="admin-schedule-alt-date"
                      >
                        Tanggal Alternatif (Wajib)
                      </label>
                      <input
                        className="mt-1 w-full rounded-xl border border-cocoa/20 bg-ivory px-3.5 py-2.5 text-sm text-espresso focus:border-cocoa focus:outline-none"
                        id="admin-schedule-alt-date"
                        onChange={(event) => setScheduleAltDate(event.target.value)}
                        type="date"
                        value={scheduleAltDate}
                      />
                    </div>
                    <div>
                      <label
                        className="block text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-cocoa"
                        htmlFor="admin-schedule-note"
                      >
                        Alasan Perubahan Tanggal
                      </label>
                      <input
                        className="mt-1 w-full rounded-xl border border-cocoa/20 bg-ivory px-3.5 py-2.5 text-sm text-espresso focus:border-cocoa focus:outline-none"
                        id="admin-schedule-note"
                        onChange={(event) => setScheduleNote(event.target.value)}
                        placeholder="Contoh: Antrean jahit penuh hingga tanggal tersebut."
                        type="text"
                        value={scheduleNote}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="mt-4">
                    <label
                      className="block text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-cocoa"
                      htmlFor="admin-quote-estimate"
                    >
                      Estimasi Tanggal Penyelesaian Disepakati
                    </label>
                    <input
                      className="mt-1 w-full rounded-xl border border-cocoa/20 bg-ivory px-3.5 py-2.5 text-sm text-espresso focus:border-cocoa focus:outline-none sm:max-w-xs"
                      id="admin-quote-estimate"
                      onChange={(event) => setQuoteEstimateInput(event.target.value)}
                      type="date"
                      value={quoteEstimateInput}
                    />
                  </div>
                )}
              </section>

              {/* 2C. Penawaran Harga & Pengiriman Keputusan */}
              <section className="rounded-[1.75rem] border border-cocoa/14 bg-cream/40 p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[0.625rem] font-semibold uppercase tracking-[0.2em] text-cocoa">
                      Penawaran Harga
                    </p>
                    <h3 className="mt-1 font-[family-name:var(--font-display)] text-xl text-espresso">
                      Penentuan Harga &amp; Kirim Penawaran
                    </h3>
                  </div>
                  <StatusBadge
                    label={`Penawaran: ${selectedOrder.invoice.quoteStatus.replace(/_/g, " ")}`}
                    tone={selectedOrder.invoice.quoteStatus === "disetujui" ? "success" : "info"}
                  />
                </div>

                {(() => {
                  const baseFee = Number.isFinite(parseRupiahInput(tailoringFeeInput))
                    ? parseRupiahInput(tailoringFeeInput)
                    : 0;
                  const extraMaterialFee = extraMaterialFeeInput.trim() && Number.isFinite(parseRupiahInput(extraMaterialFeeInput))
                    ? parseRupiahInput(extraMaterialFeeInput)
                    : 0;
                  const otherFee = otherFeeInput.trim() && Number.isFinite(parseRupiahInput(otherFeeInput))
                    ? parseRupiahInput(otherFeeInput)
                    : 0;
                  const shippingFee =
                    selectedOrder.delivery.method === "pickup"
                      ? 0
                      : quoteShippingInput.trim() && Number.isFinite(parseRupiahInput(quoteShippingInput))
                        ? parseRupiahInput(quoteShippingInput)
                        : 0;
                  const totalTailoring = baseFee + extraMaterialFee + otherFee;
                  const totalOrder = totalTailoring + shippingFee;
                  const dpPct = Math.min(100, Math.max(10, Number(dpPercentInput) || 50));
                  const dpAmount = Math.ceil((totalOrder * dpPct) / 100);
                  const remainingAmount = Math.max(0, totalOrder - dpAmount);

                  return (
                    <>
                      <div className="mt-4 grid gap-4 sm:grid-cols-2">
                        <div>
                          <label
                            className="block text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-cocoa"
                            htmlFor="admin-tailoring-fee"
                          >
                            Harga Busana (Rp)
                          </label>
                          <input
                            className="mt-1 w-full rounded-xl border border-cocoa/20 bg-ivory px-3.5 py-2.5 text-sm text-espresso focus:border-cocoa focus:outline-none"
                            disabled={isPaymentVerified(selectedOrder, "dp")}
                            id="admin-tailoring-fee"
                            onChange={(event) => setTailoringFeeInput(event.target.value)}
                            placeholder="Contoh: 650000"
                            type="text"
                            value={tailoringFeeInput}
                          />
                        </div>

                        <div>
                          <label
                            className="block text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-cocoa"
                            htmlFor="admin-extra-material-fee"
                          >
                            Biaya Bahan Tambahan (Rp)
                          </label>
                          <input
                            className="mt-1 w-full rounded-xl border border-cocoa/20 bg-ivory px-3.5 py-2.5 text-sm text-espresso focus:border-cocoa focus:outline-none"
                            disabled={isPaymentVerified(selectedOrder, "dp")}
                            id="admin-extra-material-fee"
                            onChange={(event) => setExtraMaterialFeeInput(event.target.value)}
                            placeholder="0"
                            type="text"
                            value={extraMaterialFeeInput}
                          />
                        </div>

                        <div>
                          <label
                            className="block text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-cocoa"
                            htmlFor="admin-quote-shipping"
                          >
                            Biaya Pengiriman (Rp)
                          </label>
                          <input
                            className="mt-1 w-full rounded-xl border border-cocoa/20 bg-ivory px-3.5 py-2.5 text-sm text-espresso disabled:bg-sand/40 focus:border-cocoa focus:outline-none"
                            disabled={
                              selectedOrder.delivery.method === "pickup" ||
                              isPaymentVerified(selectedOrder, "dp")
                            }
                            id="admin-quote-shipping"
                            onChange={(event) => setQuoteShippingInput(event.target.value)}
                            placeholder={
                              selectedOrder.delivery.method === "pickup"
                                ? "0 (Ambil sendiri di butik)"
                                : "Opsional saat penawaran"
                            }
                            type="text"
                            value={quoteShippingInput}
                          />
                        </div>

                        <div>
                          <label
                            className="block text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-cocoa"
                            htmlFor="admin-other-fee"
                          >
                            Biaya Tambahan Lainnya (Rp)
                          </label>
                          <input
                            className="mt-1 w-full rounded-xl border border-cocoa/20 bg-ivory px-3.5 py-2.5 text-sm text-espresso focus:border-cocoa focus:outline-none"
                            disabled={isPaymentVerified(selectedOrder, "dp")}
                            id="admin-other-fee"
                            onChange={(event) => setOtherFeeInput(event.target.value)}
                            placeholder="0"
                            type="text"
                            value={otherFeeInput}
                          />
                        </div>

                        <div>
                          <label
                            className="block text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-cocoa"
                            htmlFor="admin-dp-percent"
                          >
                            Persentase Uang Muka / DP (%)
                          </label>
                          <input
                            className="mt-1 w-full rounded-xl border border-cocoa/20 bg-ivory px-3.5 py-2.5 text-sm text-espresso focus:border-cocoa focus:outline-none"
                            disabled={isPaymentVerified(selectedOrder, "dp")}
                            id="admin-dp-percent"
                            max={100}
                            min={10}
                            onChange={(event) => setDpPercentInput(event.target.value)}
                            type="number"
                            value={dpPercentInput}
                          />
                        </div>

                        <div>
                          <label
                            className="block text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-cocoa"
                            htmlFor="admin-quote-note"
                          >
                            Catatan Tambahan Penawaran (Opsional)
                          </label>
                          <input
                            className="mt-1 w-full rounded-xl border border-cocoa/20 bg-ivory px-3.5 py-2.5 text-sm text-espresso focus:border-cocoa focus:outline-none"
                            id="admin-quote-note"
                            onChange={(event) => setQuoteNoteInput(event.target.value)}
                            placeholder="Contoh: Termasuk furing & payet bagian kerah"
                            type="text"
                            value={quoteNoteInput}
                          />
                        </div>
                      </div>

                      <div className="mt-5 rounded-2xl border border-cocoa/15 bg-ivory p-4 text-xs">
                        <p className="text-[0.625rem] font-semibold uppercase tracking-[0.16em] text-cocoa">
                          Ringkasan Penawaran Harga
                        </p>
                        <div className="mt-2.5 space-y-1.5">
                          <div className="flex justify-between">
                            <span className="text-muted">Total Biaya Jahit &amp; Bahan</span>
                            <span className="font-medium text-espresso">
                              {formatRupiah(totalTailoring)}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted">Biaya Pengiriman</span>
                            <span className="font-medium text-espresso">
                              {formatRupiah(shippingFee)}
                            </span>
                          </div>
                          <div className="flex justify-between border-t border-cocoa/12 pt-1.5 font-semibold text-espresso">
                            <span>Total Harga Pesanan</span>
                            <span>{formatRupiah(totalOrder)}</span>
                          </div>
                          <div className="flex justify-between text-cocoa">
                            <span>Nominal DP ({dpPct}%)</span>
                            <span className="font-semibold">{formatRupiah(dpAmount)}</span>
                          </div>
                          <div className="flex justify-between text-muted">
                            <span>Sisa Pembayaran</span>
                            <span className="font-medium text-espresso">
                              {formatRupiah(remainingAmount)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-end gap-3">
                        <button
                          className={buttonClass("solid")}
                          disabled={
                            isActionBusy ||
                            isPaymentVerified(selectedOrder, "dp") ||
                            selectedOrder.status === "dibatalkan"
                          }
                          onClick={() => {
                            if (designDecision === "rejected" && !designNote.trim()) {
                              setErrorMessage(
                                "Harap isi alasan & rekomendasi perbaikan desain terlebih dahulu."
                              );
                              return;
                            }
                            if (scheduleDecision === "rejected" && !scheduleAltDate.trim()) {
                              setErrorMessage(
                                "Harap pilih tanggal alternatif terlebih dahulu."
                              );
                              return;
                            }
                            const combinedNotes = [
                              designDecision === "approved"
                                ? `Desain disetujui${designNote.trim() ? `: ${designNote.trim()}` : ""}`
                                : `Desain perlu perbaikan: ${designNote.trim()}`,
                              scheduleDecision === "approved"
                                ? "Jadwal disetujui"
                                : `Usulan tanggal alternatif (${scheduleAltDate})${scheduleNote.trim() ? `: ${scheduleNote.trim()}` : ""}`,
                              quoteNoteInput.trim(),
                            ]
                              .filter(Boolean)
                              .join(" | ");

                            void executeAdminAction(
                              selectedOrder.id,
                              {
                                action: "send_quote",
                                tailoringFee: totalTailoring,
                                shippingFee:
                                  selectedOrder.delivery.method === "pickup"
                                    ? 0
                                    : quoteShippingInput.trim()
                                      ? shippingFee
                                      : null,
                                estimatedCompletionDate:
                                  scheduleDecision === "rejected" && scheduleAltDate
                                    ? scheduleAltDate
                                    : quoteEstimateInput,
                                quoteNote: combinedNotes,
                              },
                              "Hasil pemeriksaan desain, jadwal, dan penawaran harga telah dikirim kepada pelanggan."
                            );
                          }}
                          type="button"
                        >
                          Kirim Hasil Pemeriksaan &amp; Penawaran ke Pelanggan
                        </button>
                      </div>
                    </>
                  );
                })()}
              </section>

              {/* 3. Verifikasi Pembayaran & Aturan Tenggat 24 Jam */}
              <section className="space-y-4 rounded-[1.75rem] border border-cocoa/14 bg-cream/40 p-6">
                <div>
                  <p className="text-[0.625rem] font-semibold uppercase tracking-[0.2em] text-cocoa">
                    Langkah Admin 2
                  </p>
                  <h3 className="mt-1 font-[family-name:var(--font-display)] text-xl text-espresso">
                    Verifikasi Bukti Pembayaran &amp; Kontrol Batas 24 Jam
                  </h3>
                </div>

                {/* Status batas waktu 24 jam DP */}
                {selectedOrder.invoice.quoteStatus === "disetujui" &&
                !isPaymentVerified(selectedOrder, "dp") &&
                selectedOrder.status !== "dibatalkan" ? (
                  <div className="rounded-2xl border border-cocoa/14 bg-ivory p-4 text-xs">
                    <div className="flex items-start gap-2.5">
                      {getDpDeadlineState(selectedOrder).protectedByProofUpload ? (
                        <ShieldIcon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-800" />
                      ) : (
                        <ClockIcon className="mt-0.5 h-4 w-4 shrink-0 text-cocoa" />
                      )}
                      <div className="flex-1">
                        <p className="font-semibold text-espresso">
                          Status Batas Waktu DP ({paymentConfig.dpWindowHours} Jam)
                        </p>
                        <p className="mt-1 leading-relaxed text-muted">
                          {getDpDeadlineState(selectedOrder).summary}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        className="rounded-full border border-cocoa/25 bg-cream/60 px-3.5 py-1.5 text-xs font-medium text-espresso hover:border-espresso disabled:opacity-60"
                        disabled={isActionBusy}
                        onClick={() =>
                          void executeAdminAction(
                            selectedOrder.id,
                            {
                              action: "extend_dp_deadline",
                              extraHours: paymentConfig.dpWindowHours,
                            },
                            `Batas waktu pembayaran DP diperpanjang ${paymentConfig.dpWindowHours} jam.`
                          )
                        }
                        type="button"
                      >
                        Perpanjang +{paymentConfig.dpWindowHours} Jam
                      </button>

                      {getDpDeadlineState(selectedOrder).requiresAdminReview ? (
                        <button
                          className="rounded-full border border-rose/50 bg-blush/35 px-3.5 py-1.5 text-xs font-medium text-espresso hover:bg-blush/60 disabled:opacity-60"
                          disabled={isActionBusy}
                          onClick={() =>
                            void executeAdminAction(
                              selectedOrder.id,
                              { action: "evaluate_overdue" },
                              "Pesanan ditandai untuk tinjauan admin karena melewati batas 24 jam tanpa bukti."
                            )
                          }
                          type="button"
                        >
                          Tandai Perlu Tinjauan Admin
                        </button>
                      ) : null}
                    </div>
                  </div>
                ) : null}

                <div className="grid gap-4 md:grid-cols-2">
                  {renderPaymentVerificationCard(
                    selectedOrder,
                    "dp",
                    getLatestPaymentByStage(selectedOrder, "dp"),
                    dpVerifyNote,
                    setDpVerifyNote
                  )}
                  {renderPaymentVerificationCard(
                    selectedOrder,
                    "pelunasan",
                    getLatestPaymentByStage(selectedOrder, "pelunasan"),
                    settlementVerifyNote,
                    setSettlementVerifyNote
                  )}
                </div>
              </section>

              {/* 4. Kontrol 10 Tahap Produksi & Invoice Pelunasan */}
              <section className="space-y-4 rounded-[1.75rem] border border-cocoa/14 bg-cream/40 p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[0.625rem] font-semibold uppercase tracking-[0.2em] text-cocoa">
                      Langkah Admin 3
                    </p>
                    <h3 className="mt-1 font-[family-name:var(--font-display)] text-xl text-espresso">
                      Tahap Produksi &amp; Invoice Pelunasan
                    </h3>
                  </div>
                  <span className="text-xs font-medium text-cocoa">
                    Aktif: Tahap {getProductionStageMeta(selectedOrder.productionStage).step}/10 (
                    {getProductionStageMeta(selectedOrder.productionStage).shortLabel})
                  </span>
                </div>

                {!canStartProduction(selectedOrder) ? (
                  <div className="flex items-start gap-2.5 rounded-2xl border border-cocoa/15 bg-ivory p-4 text-xs text-muted">
                    <LockIcon className="mt-0.5 h-4 w-4 shrink-0 text-cocoa" />
                    <p>
                      <strong className="text-espresso">Terkunci oleh aturan DP:</strong> Produksi
                      tidak dapat dimulai sebelum pembayaran DP 50% diverifikasi admin.
                    </p>
                  </div>
                ) : null}

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      className="block text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-cocoa"
                      htmlFor="admin-stage-select"
                    >
                      Pilih Tahap Produksi
                    </label>
                    <select
                      className="mt-1 w-full rounded-xl border border-cocoa/20 bg-ivory px-3.5 py-2.5 text-sm text-espresso focus:border-cocoa focus:outline-none"
                      id="admin-stage-select"
                      onChange={(event) => setSelectedStage(event.target.value as ProductionStage)}
                      value={selectedStage}
                    >
                      {PRODUCTION_STAGES.map((stage) => {
                        const locked =
                          (stage.requiresDpVerified && !canStartProduction(selectedOrder)) ||
                          (stage.requiresSettlementVerified &&
                            !canAdvanceToFulfillment(selectedOrder));
                        return (
                          <option key={stage.id} value={stage.id}>
                            {stage.step}. {stage.label}
                            {locked ? " (Terkunci)" : ""}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div>
                    <label
                      className="block text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-cocoa"
                      htmlFor="admin-stage-estimate"
                    >
                      Estimasi Penyelesaian (Opsional)
                    </label>
                    <input
                      className="mt-1 w-full rounded-xl border border-cocoa/20 bg-ivory px-3.5 py-2.5 text-sm text-espresso focus:border-cocoa focus:outline-none"
                      id="admin-stage-estimate"
                      onChange={(event) => setEstimateUpdateInput(event.target.value)}
                      type="date"
                      value={estimateUpdateInput}
                    />
                  </div>
                </div>

                <div>
                  <label
                    className="block text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-cocoa"
                    htmlFor="admin-stage-note"
                  >
                    Catatan Progres untuk Pelanggan (Opsional)
                  </label>
                  <input
                    className="mt-1 w-full rounded-xl border border-cocoa/20 bg-ivory px-3.5 py-2.5 text-sm text-espresso focus:border-cocoa focus:outline-none"
                    id="admin-stage-note"
                    onChange={(event) => setStageNoteInput(event.target.value)}
                    placeholder="Contoh: Pemotongan pola selesai, besok lanjut penjahitan utama."
                    type="text"
                    value={stageNoteInput}
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    className={buttonClass("solid")}
                    disabled={isActionBusy || selectedOrder.status === "dibatalkan"}
                    onClick={() =>
                      void executeAdminAction(
                        selectedOrder.id,
                        {
                          action: "update_production_stage",
                          stage: selectedStage,
                          estimatedCompletionDate: estimateUpdateInput || undefined,
                          note: stageNoteInput,
                        },
                        `Tahap produksi diperbarui ke "${getProductionStageMeta(selectedStage).label}".`
                      )
                    }
                    type="button"
                  >
                    Perbarui Tahap Produksi
                  </button>
                </div>

                {/* Penerbitan Invoice Pelunasan */}
                <div className="border-t border-cocoa/12 pt-5">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-cocoa">
                    Terbitkan Invoice Pelunasan (Setelah Tahap 6: Selesai Dikerjakan)
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    Menagihkan sisa 50% biaya jahit (
                    {formatRupiah(selectedOrder.invoice.settlementTailoringAmount)})
                    {selectedOrder.delivery.method === "shipping"
                      ? " ditambah biaya pengiriman terpisah berdasarkan tarif kurir resmi."
                      : " tanpa biaya pengiriman (ambil sendiri di butik)."}
                  </p>

                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        className="block text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-cocoa"
                        htmlFor="admin-settlement-shipping"
                      >
                        Biaya Pengiriman Final (Rp)
                      </label>
                      <input
                        className="mt-1 w-full rounded-xl border border-cocoa/20 bg-ivory px-3.5 py-2 text-sm text-espresso disabled:bg-sand/40 focus:border-cocoa focus:outline-none"
                        disabled={
                          selectedOrder.delivery.method === "pickup" ||
                          isPaymentVerified(selectedOrder, "pelunasan")
                        }
                        id="admin-settlement-shipping"
                        onChange={(event) => setSettlementShippingInput(event.target.value)}
                        placeholder={
                          selectedOrder.delivery.method === "pickup"
                            ? "0 (Ambil di butik)"
                            : "Contoh: 24000"
                        }
                        type="text"
                        value={settlementShippingInput}
                      />
                    </div>
                    <div>
                      <label
                        className="block text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-cocoa"
                        htmlFor="admin-settlement-note"
                      >
                        Catatan Invoice Pelunasan
                      </label>
                      <input
                        className="mt-1 w-full rounded-xl border border-cocoa/20 bg-ivory px-3.5 py-2 text-sm text-espresso focus:border-cocoa focus:outline-none"
                        id="admin-settlement-note"
                        onChange={(event) => setSettlementNoteInput(event.target.value)}
                        placeholder="Contoh: Tarif JNE Reguler Sleman ke Bandung"
                        type="text"
                        value={settlementNoteInput}
                      />
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-muted">
                      {getProductionStageIndex(selectedOrder.productionStage) <
                      getProductionStageIndex("selesai_dikerjakan")
                        ? "Tersedia setelah status mencapai Tahap 6 (Selesai dikerjakan)."
                        : "Siap menerbitkan Invoice Pelunasan."}
                    </span>
                    <button
                      className={buttonClass("outline")}
                      disabled={
                        isActionBusy ||
                        isPaymentVerified(selectedOrder, "pelunasan") ||
                        selectedOrder.status === "dibatalkan"
                      }
                      onClick={() =>
                        void executeAdminAction(
                          selectedOrder.id,
                          {
                            action: "issue_settlement_invoice",
                            shippingFee:
                              selectedOrder.delivery.method === "pickup"
                                ? 0
                                : parseRupiahInput(settlementShippingInput),
                            note: settlementNoteInput,
                          },
                          "Invoice Pelunasan telah diterbitkan dan tersedia di halaman Lacak Pesanan."
                        )
                      }
                      type="button"
                    >
                      Terbitkan Invoice Pelunasan
                    </button>
                  </div>
                </div>
              </section>

              {/* 5. Pengiriman / Pengambilan & Penyelesaian */}
              <section className="space-y-4 rounded-[1.75rem] border border-cocoa/14 bg-cream/40 p-6">
                <div className="flex items-center gap-2">
                  <TruckIcon className="h-4 w-4 text-cocoa" />
                  <h3 className="font-[family-name:var(--font-display)] text-xl text-espresso">
                    {selectedOrder.delivery.method === "shipping"
                      ? "Pengiriman Kurir & Nomor Resi"
                      : "Pengambilan di Celmira Boutique"}
                  </h3>
                </div>

                {!canAdvanceToFulfillment(selectedOrder) ? (
                  <p className="rounded-xl border border-cocoa/12 bg-ivory px-4 py-3 text-xs text-muted">
                    Serah terima dan pengiriman baru aktif setelah pelunasan diverifikasi oleh
                    admin.
                  </p>
                ) : selectedOrder.delivery.method === "shipping" ? (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        className="block text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-cocoa"
                        htmlFor="admin-courier"
                      >
                        Jasa Pengiriman Resmi
                      </label>
                      <input
                        className="mt-1 w-full rounded-xl border border-cocoa/20 bg-ivory px-3.5 py-2 text-sm text-espresso focus:border-cocoa focus:outline-none"
                        id="admin-courier"
                        onChange={(event) => setCourierNameInput(event.target.value)}
                        placeholder="Contoh: JNE Reguler / J&T / Paxel"
                        type="text"
                        value={courierNameInput}
                      />
                    </div>
                    <div>
                      <label
                        className="block text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-cocoa"
                        htmlFor="admin-resi"
                      >
                        Nomor Resi
                      </label>
                      <input
                        className="mt-1 w-full rounded-xl border border-cocoa/20 bg-ivory px-3.5 py-2 text-sm text-espresso focus:border-cocoa focus:outline-none"
                        id="admin-resi"
                        onChange={(event) => setTrackingNumberInput(event.target.value)}
                        placeholder="Masukkan nomor resi asli dari kurir"
                        type="text"
                        value={trackingNumberInput}
                      />
                    </div>
                  </div>
                ) : (
                  <div>
                    <label
                      className="block text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-cocoa"
                      htmlFor="admin-pickup-note"
                    >
                      Catatan Jadwal Pengambilan di Butik
                    </label>
                    <input
                      className="mt-1 w-full rounded-xl border border-cocoa/20 bg-ivory px-3.5 py-2 text-sm text-espresso focus:border-cocoa focus:outline-none"
                      id="admin-pickup-note"
                      onChange={(event) => setPickupNoteInput(event.target.value)}
                      placeholder="Contoh: Siap diambil Senin–Sabtu pukul 09.00–17.00 WIB"
                      type="text"
                      value={pickupNoteInput}
                    />
                  </div>
                )}

                <div className="flex flex-wrap gap-2.5">
                  <button
                    className={buttonClass("outline")}
                    disabled={isActionBusy || !canAdvanceToFulfillment(selectedOrder)}
                    onClick={() =>
                      void executeAdminAction(
                        selectedOrder.id,
                        {
                          action: "update_fulfillment",
                          courierName: courierNameInput,
                          trackingNumber: trackingNumberInput,
                          pickupReadyNote: pickupNoteInput,
                          fulfillmentAction: "mark_dispatched_or_ready",
                        },
                        selectedOrder.delivery.method === "shipping"
                          ? "Pesanan ditandai Dalam Pengiriman beserta data resi."
                          : "Pesanan ditandai Siap Diambil di Celmira Boutique."
                      )
                    }
                    type="button"
                  >
                    {selectedOrder.delivery.method === "shipping"
                      ? "Tandai Dalam Pengiriman"
                      : "Tandai Siap Diambil"}
                  </button>

                  <button
                    className={buttonClass("solid")}
                    disabled={
                      isActionBusy ||
                      !canAdvanceToFulfillment(selectedOrder) ||
                      selectedOrder.status === "selesai"
                    }
                    onClick={() =>
                      void executeAdminAction(
                        selectedOrder.id,
                        {
                          action: "update_fulfillment",
                          courierName: courierNameInput,
                          trackingNumber: trackingNumberInput,
                          pickupReadyNote: pickupNoteInput,
                          fulfillmentAction: "mark_completed",
                        },
                        "Pesanan ditandai Selesai."
                      )
                    }
                    type="button"
                  >
                    Tandai Pesanan Selesai
                  </button>
                </div>
              </section>

              {/* 6. Pembatalan Pesanan Tercatat */}
              {selectedOrder.status !== "selesai" && selectedOrder.status !== "dibatalkan" ? (
                <section className="rounded-[1.75rem] border border-red-800/18 bg-red-50/40 p-5">
                  <h3 className="font-[family-name:var(--font-sans)] text-xs font-semibold uppercase tracking-[0.16em] text-red-900">
                    Pembatalan Pesanan (Tercatat pada Riwayat)
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-red-900/80">
                    Jika pelanggan sudah mengunggah bukti pembayaran DP sebelum batas waktu 24 jam,
                    pembatalan karena batas waktu ditolak otomatis oleh sistem hingga bukti
                    diperiksa.
                  </p>
                  <div className="mt-3 flex flex-col gap-2.5 sm:flex-row">
                    <input
                      className="flex-1 rounded-xl border border-red-800/20 bg-ivory px-3.5 py-2 text-xs text-espresso focus:border-red-800/50 focus:outline-none"
                      onChange={(event) => setCancelReasonInput(event.target.value)}
                      placeholder="Tuliskan alasan pembatalan resmi (minimal 5 karakter)..."
                      type="text"
                      value={cancelReasonInput}
                    />
                    <button
                      className="rounded-full border border-red-800/30 bg-red-100/80 px-4 py-2 text-xs font-medium text-red-950 transition-colors hover:bg-red-200/80 disabled:opacity-60"
                      disabled={isActionBusy}
                      onClick={() =>
                        void executeAdminAction(
                          selectedOrder.id,
                          {
                            action: "cancel_order",
                            reason: cancelReasonInput,
                            isTimeoutCancellation:
                              selectedOrder.status === "perlu_tinjauan_admin" ||
                              getDpDeadlineState(selectedOrder).requiresAdminReview ||
                              getDpDeadlineState(selectedOrder).protectedByProofUpload,
                          },
                          "Pesanan telah dibatalkan dan alasan pembatalan tercatat pada riwayat."
                        )
                      }
                      type="button"
                    >
                      Batalkan Pesanan
                    </button>
                  </div>
                </section>
              ) : null}

              {/* 7. Riwayat Transaksi & Perubahan Status */}
              <OrderHistoryLog
                history={selectedOrder.history}
                title="Riwayat Transaksi & Perubahan Status Pesanan"
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
