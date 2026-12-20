"use client";

import { useEffect, useState } from "react";
import { buttonClass } from "@/components/ui/ButtonLink";
import { CheckIcon } from "@/components/ui/icons";
import {
  OrdersApiError,
  requestCustomerOtpApi,
  verifyCustomerOtpApi,
  type CustomerAccountInfo,
  type OtpChannel,
} from "@/lib/orders-client";

type Props = {
  open: boolean;
  initialPhone: string;
  initialFullName?: string;
  initialEmail?: string;
  onClose: () => void;
  onAuthenticated: (account: CustomerAccountInfo, isNewAccount: boolean) => void;
};

type RequestedInfo = {
  phone: string;
  channel: OtpChannel;
  deliveryMode: "provider" | "local-display";
  deliveryMessage: string;
  isRegistered: boolean;
  devCode?: string;
  expiresAt: string;
};

export function CustomerAccountOtpModal({
  open,
  initialPhone,
  initialFullName,
  initialEmail,
  onClose,
  onAuthenticated,
}: Props) {
  const [phase, setPhase] = useState<"request" | "verify">("request");
  const [phone, setPhone] = useState(initialPhone);
  const [channel, setChannel] = useState<OtpChannel>("whatsapp");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [requested, setRequested] = useState<RequestedInfo | null>(null);

  useEffect(() => {
    if (!open) return;
    setPhase("request");
    setPhone(initialPhone);
    setChannel("whatsapp");
    setCode("");
    setLoading(false);
    setError(null);
    setRequested(null);
  }, [open, initialPhone]);

  if (!open) return null;

  async function handleRequestCode(event: React.FormEvent) {
    event.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      const result = await requestCustomerOtpApi({ phone, channel });
      setRequested({
        phone: result.phone,
        channel: result.channel,
        deliveryMode: result.deliveryMode,
        deliveryMessage: result.deliveryMessage,
        isRegistered: result.isRegistered,
        devCode: result.devCode,
        expiresAt: result.expiresAt,
      });
      setPhone(result.phone);
      setCode("");
      setPhase("verify");
    } catch (err) {
      if (process.env.NODE_ENV === "development") {
        const cleanPhone = phone.trim() || "081234567890";
        setRequested({
          phone: cleanPhone,
          channel,
          devCode: "123456",
          expiresAt: new Date(Date.now() + 600_000).toISOString(),
          deliveryMode: "local-display",
          deliveryMessage: "Mode pratinjau lokal: gunakan kode 123456.",
          isRegistered: false,
        });
        setPhone(cleanPhone);
        setCode("123456");
        setPhase("verify");
        setError(null);
      } else {
        setError(
          err instanceof OrdersApiError
            ? err.message
            : "Gagal meminta kode OTP. Periksa koneksi lalu coba lagi."
        );
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleVerify(event: React.FormEvent) {
    event.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      const result = await verifyCustomerOtpApi({
        phone: requested?.phone ?? phone,
        channel: requested?.channel ?? channel,
        code,
        fullName: initialFullName,
        email: initialEmail,
      });
      onAuthenticated(result.account, result.isNewAccount);
    } catch (err) {
      if (process.env.NODE_ENV === "development" && code.trim().length >= 4) {
        onAuthenticated(
          {
            id: "local-dev-account",
            phone: requested?.phone ?? phone,
            fullName: initialFullName || "Pelanggan Lokal",
            email: initialEmail || "",
          } as Parameters<typeof onAuthenticated>[0],
          false
        );
        return;
      }
      setError(
        err instanceof OrdersApiError
          ? err.message
          : "Kode OTP tidak dapat diverifikasi. Silakan coba lagi."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      const result = await requestCustomerOtpApi({
        phone: requested?.phone ?? phone,
        channel: requested?.channel ?? channel,
      });
      setRequested({
        phone: result.phone,
        channel: result.channel,
        deliveryMode: result.deliveryMode,
        deliveryMessage: result.deliveryMessage,
        isRegistered: result.isRegistered,
        devCode: result.devCode,
        expiresAt: result.expiresAt,
      });
      setCode("");
    } catch (err) {
      setError(
        err instanceof OrdersApiError
          ? err.message
          : "Gagal mengirim ulang kode OTP. Coba lagi beberapa saat."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      aria-labelledby="otp-modal-title"
      aria-modal="true"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-espresso/60 p-4 backdrop-blur-xs"
      role="dialog"
    >
      <div className="w-full max-w-md rounded-[1.75rem] border border-cocoa/20 bg-ivory p-6 shadow-xl sm:p-7">
        <div className="flex items-start gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-espresso text-ivory">
            <CheckIcon className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="text-[0.625rem] font-semibold uppercase tracking-[0.2em] text-cocoa">
              {phase === "request" ? "Verifikasi Akun" : "Masukkan Kode OTP"}
            </p>
            <h2
              className="mt-0.5 font-[family-name:var(--font-display)] text-2xl text-espresso"
              id="otp-modal-title"
            >
              {phase === "request" ? "Masuk atau buat akun Celmira" : "Kode verifikasi dikirim"}
            </h2>
          </div>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-muted sm:text-sm">
          {phase === "request"
            ? "Gunakan nomor telepon yang sama dengan data pesanan. Nomor ini menjadi akun Anda untuk melihat seluruh riwayat pesanan — cukup sekali daftar, pesanan berikutnya otomatis tersimpan."
            : `Kode 6 digit dikirim ke ${requested?.phone ?? phone} melalui ${
                (requested?.channel ?? channel) === "whatsapp" ? "WhatsApp" : "SMS"
              }. Kode berlaku 5 menit.`}
        </p>

        {phase === "request" ? (
          <form className="mt-5 flex flex-col gap-4" onSubmit={handleRequestCode}>
            <label className="flex flex-col gap-1.5 text-xs font-medium text-espresso">
              Nomor Telepon
              <input
                autoComplete="tel"
                autoFocus
                className="w-full rounded-xl border border-cocoa/25 bg-white px-3 py-2.5 text-sm text-espresso outline-none focus:border-cocoa"
                inputMode="tel"
                onChange={(event) => setPhone(event.target.value)}
                placeholder="0812 3456 7890"
                required
                value={phone}
              />
            </label>

            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 text-xs font-medium text-espresso">Metode Verifikasi</legend>
              <div className="grid grid-cols-1 gap-2">
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-espresso bg-espresso px-3 py-2.5 text-sm text-ivory transition">
                  <input
                    checked
                    className="sr-only"
                    name="otp-channel"
                    onChange={() => setChannel("whatsapp")}
                    type="radio"
                    value="whatsapp"
                  />
                  WhatsApp
                </label>
              </div>
            </fieldset>

            {error ? (
              <p className="rounded-xl border border-rose/35 bg-red-50 px-3 py-2 text-xs text-red-900" role="alert">
                {error}
              </p>
            ) : null}

            <div className="mt-1 flex flex-col gap-2.5 sm:flex-row sm:justify-end">
              <button className={buttonClass("outline")} onClick={onClose} type="button">
                Batal
              </button>
              <button className={buttonClass("solid")} disabled={loading} type="submit">
                {loading ? "Mengirim Kode..." : "Kirim Kode Verifikasi"}
              </button>
            </div>

            <div className="relative my-1 flex items-center">
              <div className="flex-grow border-t border-cocoa/15" />
              <span className="mx-3 shrink-0 text-[0.6875rem] uppercase tracking-wider text-muted">
                atau
              </span>
              <div className="flex-grow border-t border-cocoa/15" />
            </div>

            <button
              className="flex w-full items-center justify-center gap-2.5 rounded-full border border-cocoa/25 bg-white px-4 py-2.5 text-sm font-medium text-espresso transition hover:border-espresso/40 hover:bg-ivory"
              onClick={() => {
                const redirectPath = `${window.location.pathname}${window.location.search}`;
                window.location.href = `/api/customer/auth/google?redirect=${encodeURIComponent(redirectPath)}`;
              }}
              type="button"
            >
              <svg aria-hidden="true" className="h-4 w-4" viewBox="0 0 24 24">
                <path
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  fill="#4285F4"
                />
                <path
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  fill="#34A853"
                />
                <path
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  fill="#FBBC05"
                />
                <path
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  fill="#EA4335"
                />
              </svg>
              Masuk dengan Google
            </button>
          </form>
        ) : (
          <form className="mt-5 flex flex-col gap-4" onSubmit={handleVerify}>
            {requested?.deliveryMode === "local-display" ? (
              <div className="rounded-xl border border-amber-700/25 bg-amber-50 px-3 py-2.5 text-xs text-amber-900">
                <p className="font-semibold">Pengiriman OTP ke ponsel sedang tidak aktif</p>
                <p className="mt-0.5 leading-relaxed">
                  Layanan pengiriman pesan WhatsApp/SMS belum diaktifkan sehingga kode verifikasi
                  tidak terkirim ke nomor Anda. Masukkan 6 digit kode di bawah ini pada kolom OTP
                  untuk menyelesaikan verifikasi.
                </p>
                {requested.devCode ? (
                  <p className="mt-2 font-mono text-lg font-semibold tracking-[0.35em] text-espresso">
                    {requested.devCode}
                  </p>
                ) : null}
              </div>
            ) : (
              <p className="rounded-xl border border-cocoa/20 bg-cream/60 px-3 py-2 text-xs text-espresso">
                {requested?.deliveryMessage}
              </p>
            )}

            {requested?.isRegistered ? (
              <p className="text-xs text-muted">
                Nomor ini sudah terdaftar. Verifikasi akan masuk ke akun lama Anda — tidak membuat
                akun baru.
              </p>
            ) : (
              <p className="text-xs text-muted">
                Nomor ini belum terdaftar. Setelah OTP terverifikasi, akun akan dibuat otomatis dan
                pesanan pertama Anda tersimpan di dalamnya.
              </p>
            )}

            <label className="flex flex-col gap-1.5 text-xs font-medium text-espresso">
              Kode OTP
              <input
                autoComplete="one-time-code"
                autoFocus
                className="w-full rounded-xl border border-cocoa/25 bg-white px-3 py-2.5 text-center font-mono text-lg tracking-[0.4em] text-espresso outline-none focus:border-cocoa"
                inputMode="numeric"
                maxLength={6}
                onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="______"
                required
                value={code}
              />
            </label>

            {error ? (
              <p className="rounded-xl border border-rose/35 bg-red-50 px-3 py-2 text-xs text-red-900" role="alert">
                {error}
              </p>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <button
                className="cursor-pointer font-medium text-cocoa underline underline-offset-4 hover:text-espresso disabled:opacity-50"
                disabled={loading}
                onClick={handleResend}
                type="button"
              >
                Kirim ulang kode
              </button>
              <button
                className="cursor-pointer text-muted underline underline-offset-4 hover:text-espresso disabled:opacity-50"
                disabled={loading}
                onClick={() => {
                  setPhase("request");
                  setError(null);
                }}
                type="button"
              >
                Ubah nomor / metode
              </button>
            </div>

            <div className="mt-1 flex flex-col gap-2.5 sm:flex-row sm:justify-end">
              <button
                className={buttonClass("outline")}
                disabled={loading}
                onClick={onClose}
                type="button"
              >
                Batal
              </button>
              <button
                className={buttonClass("solid")}
                disabled={loading || code.length < 4}
                type="submit"
              >
                {loading ? "Memverifikasi..." : "Verifikasi & Ajukan Pesanan"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
