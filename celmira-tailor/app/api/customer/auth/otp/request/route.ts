import { getChatEnv } from "@/lib/server/cf-env";
import {
  deliverCustomerOtpCode,
  formatPhoneForDisplay,
  getCustomerAccountByPhone,
  isLocalOtpDisplayAllowed,
  normalizePhoneNumber,
  requestCustomerOtpCode,
  type OtpChannel,
} from "@/lib/server/customer-account";
import {
  OTP_REQUEST_RATE_LIMIT,
  buildRateLimitKey,
  checkRateLimit,
  extractClientIp,
  recordRateLimitFailure,
} from "@/lib/server/rate-limit";

export async function POST(request: Request) {
  const env = getChatEnv();

  let payload: { phone?: string; channel?: string };
  try {
    payload = (await request.json()) as typeof payload;
  } catch {
    return Response.json({ error: "Payload permintaan OTP tidak valid." }, { status: 400 });
  }

  const phoneNorm = normalizePhoneNumber(String(payload.phone ?? ""));
  if (!phoneNorm) {
    return Response.json(
      { error: "Masukkan nomor telepon yang valid, contoh 0812 3456 7890." },
      { status: 400 }
    );
  }

  if (payload.channel === "sms") {
    return Response.json(
      { error: "Pengiriman OTP melalui SMS belum tersedia. Pilih WhatsApp.", code: "OTP_CHANNEL_UNSUPPORTED" },
      { status: 400, headers: { "cache-control": "no-store" } }
    );
  }

  const channel: OtpChannel = "whatsapp";
  if (!env.FONNTE_API_TOKEN?.trim() && !isLocalOtpDisplayAllowed()) {
    return Response.json(
      {
        error:
          "Pengiriman OTP belum dikonfigurasi. Admin perlu mengatur secret FONNTE_API_TOKEN di Cloudflare.",
        code: "OTP_DELIVERY_NOT_CONFIGURED",
      },
      { status: 503, headers: { "cache-control": "no-store" } }
    );
  }

  const rateKey = await buildRateLimitKey("otp_request", extractClientIp(request), phoneNorm);
  const rateCheck = await checkRateLimit(env.DB, rateKey, OTP_REQUEST_RATE_LIMIT);
  if (!rateCheck.allowed) {
    const minutes = Math.max(1, Math.ceil(rateCheck.retryAfterSeconds / 60));
    return Response.json(
      {
        error: `Terlalu banyak permintaan kode. Coba lagi dalam ${minutes} menit.`,
        retryAfterSeconds: rateCheck.retryAfterSeconds,
      },
      {
        status: 429,
        headers: {
          "cache-control": "no-store",
          "retry-after": String(rateCheck.retryAfterSeconds),
        },
      }
    );
  }

  const requested = await requestCustomerOtpCode(env.DB, {
    phoneNorm,
    channel,
    secret: env.AUTH_SIGNING_SECRET,
  });
  if (!requested.ok) {
    if (requested.status === 429 && requested.retryAfterSeconds) {
      await recordRateLimitFailure(env.DB, rateKey, OTP_REQUEST_RATE_LIMIT);
    }
    return Response.json(
      { error: requested.error, retryAfterSeconds: requested.retryAfterSeconds },
      {
        status: requested.status,
        headers: requested.retryAfterSeconds
          ? { "retry-after": String(requested.retryAfterSeconds), "cache-control": "no-store" }
          : { "cache-control": "no-store" },
      }
    );
  }

  const phoneDisplay = formatPhoneForDisplay(phoneNorm);
  const delivery = await deliverCustomerOtpCode(env, {
    phoneNorm,
    phoneDisplay,
    code: requested.code,
    channel,
  });

  // Penyedia dikonfigurasi tetapi gagal: jangan ungkap kode ke klien.
  if (!delivery.delivered && delivery.mode === "provider") {
    return Response.json({ error: delivery.message }, { status: 502 });
  }

  const existingAccount = await getCustomerAccountByPhone(env.DB, phoneNorm);

  return Response.json(
    {
      ok: true,
      phone: phoneDisplay,
      channel,
      expiresAt: requested.expiresAt,
      deliveryMode: delivery.mode,
      deliveryMessage: delivery.message,
      isRegistered: Boolean(existingAccount),
      devCode: delivery.mode === "local-display" ? delivery.devCode : undefined,
    },
    { status: 200, headers: { "cache-control": "no-store" } }
  );
}
