"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { buttonClass } from "@/components/ui/ButtonLink";
import { StatusBadge } from "@/components/track/StatusBadge";
import { ArrowRight } from "@/components/ui/icons";
import { startChatRealtime } from "@/lib/chat-realtime";
import { groupOrdersByActivity, maskPhoneNumber } from "@/lib/customer-profile";
import {
  formatDateOnlyId,
  formatRupiah,
  getPaymentSummaryBadge,
} from "@/lib/order-tracking";
import { getOrderJourney } from "@/lib/order-journey";
import {
  OrdersApiError,
  fetchCustomerAccountApi,
  fetchCustomerOrdersApi,
  logoutCustomerAccountApi,
  requestCustomerOtpApi,
  verifyCustomerOtpApi,
  type CustomerAccountInfo,
} from "@/lib/orders-client";
import type { SubmittedOrder } from "@/lib/types/tailor";

type RequestedOtp = {
  phone: string;
  deliveryMode: "provider" | "local-display";
  deliveryMessage: string;
  isRegistered: boolean;
  devCode?: string;
};

export function CustomerAccountPage() {
  const [loading, setLoading] = useState(true);
  const [account, setAccount] = useState<CustomerAccountInfo | null>(null);
  const [orders, setOrders] = useState<SubmittedOrder[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [me, orderRes] = await Promise.all([
        fetchCustomerAccountApi(),
        fetchCustomerOrdersApi(),
      ]);
      setAccount(me.authenticated ? me.account ?? null : null);
      setOrders(me.authenticated ? orderRes.orders : []);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : "Gagal memuat data akun. Silakan coba lagi."
      );
      setAccount(null);
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshOrdersSilently = useCallback(async () => {
    try {
      const orderRes = await fetchCustomerOrdersApi();
      setOrders(orderRes.orders);
    } catch {
      // Abaikan gangguan sementara saat sinkronisasi latar belakang
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!account) return;
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        void refreshOrdersSilently();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    const stopRealtime = startChatRealtime({
      role: "customer",
      enabled: true,
      onEvent: (event) => {
        if (event.type === "order:updated") {
          void refreshOrdersSilently();
        }
      },
      onSyncNeeded: () => refreshOrdersSilently(),
    });
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      stopRealtime();
    };
  }, [account, refreshOrdersSilently]);

  async function handleLogout() {
    setLoggingOut(true);
    setLoadError(null);
    try {
      await logoutCustomerAccountApi();
      setAccount(null);
      setOrders([]);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Gagal keluar dari akun.");
    } finally {
      setLoggingOut(false);
    }
  }

  const grouped = groupOrdersByActivity(orders);

  return (
    <div className="shell py-12 sm:py-16 lg:py-20">
      <div className="max-w-3xl">
        <p className="eyebrow">Akun Pelanggan</p>
        <h1 className="mt-4 text-balance text-[2.2rem] leading-[1.1] text-espresso sm:text-[3rem]">
          Semua pesanan Anda di satu tempat.
        </h1>
        <p className="mt-4 text-pretty text-[0.9875rem] leading-[1.85] text-muted">
          Masuk dengan nomor WhatsApp yang terdaftar untuk melihat seluruh pesanan aktif dan
          selesai. Pesanan milik akun Anda terbuka tanpa verifikasi ulang.
        </p>
      </div>

      {loadError ? (
        <div className="mt-6 rounded-2xl border border-red-800/20 bg-red-50 px-4 py-3 text-xs font-medium text-red-900">
          {loadError}
        </div>
      ) : null}

      {loading ? (
        <p className="mt-10 text-sm text-muted">Memuat data akun...</p>
      ) : account ? (
        <AccountView
          account={account}
          grouped={grouped}
          loggingOut={loggingOut}
          onLogout={() => void handleLogout()}
        />
      ) : (
        <LoginPanel onAuthenticated={() => void load()} />
      )}
    </div>
  );
}

function AccountView({
  account,
  grouped,
  loggingOut,
  onLogout,
}: {
  account: CustomerAccountInfo;
  grouped: { active: SubmittedOrder[]; completed: SubmittedOrder[] };
  loggingOut: boolean;
  onLogout: () => void;
}) {
  return (
    <div className="mt-10 space-y-8">
      <section className="rounded-[1.75rem] border border-cocoa/15 bg-cream/55 p-6 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[0.625rem] font-semibold uppercase tracking-[0.16em] text-cocoa">
              Sedang masuk
            </p>
            <p className="mt-1.5 font-[family-name:var(--font-display)] text-xl text-espresso">
              {account.fullName?.trim() || "Pelanggan Celmira"}
            </p>
            <p className="mt-0.5 text-sm text-muted">
              Nomor terdaftar: <span className="font-mono">{maskPhoneNumber(account.phone)}</span>
            </p>
          </div>
          <button
            className={buttonClass("outline")}
            disabled={loggingOut}
            onClick={onLogout}
            type="button"
          >
            {loggingOut ? "Keluar..." : "Keluar dari Akun"}
          </button>
        </div>
        <p className="mt-4 text-xs leading-relaxed text-muted">
          Data nama, kontak, dan alamat pengiriman terakhir tersimpan pada akun ini dan otomatis
          diisikan pada pesanan berikutnya. Anda tetap dapat mengubahnya pada langkah Identitas.
        </p>
      </section>

      <OrderSection
        orders={grouped.active}
        title="Pesanan Aktif"
        emptyHint="Belum ada pesanan aktif."
      />
      <OrderSection
        orders={grouped.completed}
        title="Pesanan Selesai"
        emptyHint="Belum ada pesanan selesai."
      />
    </div>
  );
}

function OrderSection({
  title,
  emptyHint,
  orders,
}: {
  title: string;
  emptyHint: string;
  orders: SubmittedOrder[];
}) {
  return (
    <section className="rounded-[1.75rem] border border-cocoa/15 bg-ivory p-6 sm:p-7">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-[family-name:var(--font-display)] text-lg text-espresso">{title}</h2>
        <span className="rounded-full border border-cocoa/18 bg-cream px-2.5 py-0.5 text-[0.625rem] font-medium uppercase tracking-[0.14em] text-cocoa">
          {orders.length} pesanan
        </span>
      </div>

      {orders.length === 0 ? (
        <p className="mt-4 text-sm text-muted">{emptyHint}</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {orders.map((order) => {
            const journey = getOrderJourney(order);
            const paymentBadge = getPaymentSummaryBadge(order);
            return (
              <li key={order.id}>
                <Link
                  className="flex flex-col gap-3 rounded-2xl border border-cocoa/12 bg-cream/35 p-4 transition-colors hover:border-cocoa/35 hover:bg-cream/65 sm:flex-row sm:items-center sm:justify-between"
                  href={`/track?code=${encodeURIComponent(order.orderCode)}`}
                >
                  <div className="min-w-0">
                    <p className="truncate font-mono text-xs font-semibold text-espresso">
                      {order.orderCode}
                    </p>
                    <p className="mt-1 text-sm font-medium text-espresso">{order.categoryName}</p>
                    <p className="mt-0.5 text-xs text-muted">
                      Dipesan {formatDateOnlyId(order.createdAt)}
                      {order.targetDate ? ` · Target ${formatDateOnlyId(order.targetDate)}` : ""}
                      {order.status === "menunggu_dp" && order.invoice.dpAmount
                        ? ` · DP ${formatRupiah(order.invoice.dpAmount)}`
                        : ""}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <StatusBadge
                      label={journey.subStatus || journey.stageLabel}
                      tone={journey.tone}
                    />
                    {order.invoice.quoteStatus === "disetujui" &&
                    paymentBadge.label !== (journey.subStatus || journey.stageLabel) ? (
                      <StatusBadge label={paymentBadge.label} tone={paymentBadge.tone} />
                    ) : null}
                    <ArrowRight className="h-4 w-4 text-cocoa" />
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function LoginPanel({ onAuthenticated }: { onAuthenticated: () => void }) {
  const [phase, setPhase] = useState<"request" | "verify">("request");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [requested, setRequested] = useState<RequestedOtp | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const result = await requestCustomerOtpApi({ phone, channel: "whatsapp" });
      setRequested({
        phone: result.phone,
        deliveryMode: result.deliveryMode,
        deliveryMessage: result.deliveryMessage,
        isRegistered: result.isRegistered,
        devCode: result.devCode,
      });
      setPhase("verify");
    } catch (err) {
      setError(
        err instanceof OrdersApiError || err instanceof Error
          ? err.message
          : "Gagal mengirim kode OTP."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleVerify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await verifyCustomerOtpApi({ phone, channel: "whatsapp", code });
      onAuthenticated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kode OTP tidak valid.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="mt-10 max-w-xl rounded-[1.75rem] border border-cocoa/15 bg-cream/55 p-6 sm:p-7">
      <h2 className="font-[family-name:var(--font-display)] text-xl text-espresso">
        Masuk ke Akun Anda
      </h2>
      <p className="mt-2 text-xs leading-relaxed text-muted">
        Gunakan nomor WhatsApp yang sudah pernah dipakai mengajukan pesanan. Kode OTP dikirim ke
        nomor tersebut.
      </p>

      {phase === "request" ? (
        <form className="mt-5 space-y-4" onSubmit={handleRequest}>
          <div>
            <label
              className="block text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-cocoa"
              htmlFor="account-phone"
            >
              Nomor WhatsApp
            </label>
            <input
              autoComplete="tel"
              className="mt-1.5 w-full rounded-2xl border border-cocoa/20 bg-ivory px-4 py-3 text-sm text-espresso placeholder:text-muted/65 focus:border-cocoa focus:outline-none"
              id="account-phone"
              inputMode="tel"
              onChange={(event) => setPhone(event.target.value)}
              placeholder="Contoh: 081234567890"
              required
              type="tel"
              value={phone}
            />
          </div>
          {error ? <p className="text-xs font-medium text-red-800">{error}</p> : null}
          <button className={buttonClass("solid")} disabled={loading} type="submit">
            {loading ? "Mengirim Kode..." : "Kirim Kode OTP"}
          </button>
        </form>
      ) : requested && !requested.isRegistered ? (
        <div className="mt-5 space-y-4">
          <div className="rounded-2xl border border-cocoa/20 bg-ivory px-4 py-3 text-xs leading-relaxed text-espresso">
            Nomor <strong>{requested.phone}</strong> belum memiliki akun Celmira. Akun dibuat
            otomatis saat Anda mengajukan pesanan pertama, lalu nomor ini dapat dipakai untuk masuk.
          </div>
          <Link className={buttonClass("solid")} href="/orders">
            Mulai Pesanan
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <form className="mt-5 space-y-4" onSubmit={handleVerify}>
          <div className="rounded-2xl border border-cocoa/20 bg-ivory px-4 py-3 text-xs leading-relaxed text-espresso">
            <p className="font-semibold">Kode OTP untuk {requested?.phone}</p>
            <p className="mt-1 text-muted">{requested?.deliveryMessage}</p>
            {requested?.deliveryMode === "local-display" && requested.devCode ? (
              <div className="mt-2 rounded-xl border border-amber-700/25 bg-amber-50 px-3 py-2.5 text-xs text-amber-900">
                <p className="font-semibold">Pengiriman OTP ke ponsel sedang tidak aktif</p>
                <p className="mt-0.5 leading-relaxed">
                  Kode tidak dikirim melalui WhatsApp/SMS. Masukkan 6 digit kode berikut pada kolom
                  di bawah untuk masuk ke akun Anda:
                </p>
                <p className="mt-1.5 font-mono text-base font-semibold tracking-[0.18em]">
                  {requested.devCode}
                </p>
              </div>
            ) : null}
          </div>
          <div>
            <label
              className="block text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-cocoa"
              htmlFor="account-otp"
            >
              Kode OTP
            </label>
            <input
              autoComplete="one-time-code"
              className="mt-1.5 w-full rounded-2xl border border-cocoa/20 bg-ivory px-4 py-3 font-mono text-base tracking-[0.2em] text-espresso focus:border-cocoa focus:outline-none"
              id="account-otp"
              inputMode="numeric"
              maxLength={6}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
              placeholder="6 digit"
              required
              type="text"
              value={code}
            />
          </div>
          {error ? <p className="text-xs font-medium text-red-800">{error}</p> : null}
          <div className="flex flex-wrap gap-2.5">
            <button className={buttonClass("solid")} disabled={loading} type="submit">
              {loading ? "Memverifikasi..." : "Masuk ke Akun"}
            </button>
            <button
              className={buttonClass("outline")}
              disabled={loading}
              onClick={() => {
                setPhase("request");
                setCode("");
                setError(null);
              }}
              type="button"
            >
              Ganti Nomor
            </button>
          </div>
        </form>
      )}

      <p className="mt-5 border-t border-cocoa/12 pt-4 text-xs leading-relaxed text-muted">
        Belum pernah memesan?{" "}
        <Link className="font-medium text-cocoa underline underline-offset-4" href="/orders">
          Mulai pesanan pertama Anda
        </Link>{" "}
        — akun akan dibuat otomatis setelah pesanan berhasil diajukan.
      </p>
    </section>
  );
}
