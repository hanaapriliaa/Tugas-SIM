import { getChatEnv } from "@/lib/server/cf-env";
import {
  createCustomerAccountSession,
  getCustomerAccountByPhone,
  normalizePhoneNumber,
  upsertCustomerAccountByPhone,
  verifyCustomerOtpCode,
  type OtpChannel,
} from "@/lib/server/customer-account";
import {
  OTP_VERIFY_RATE_LIMIT,
  buildRateLimitKey,
  checkRateLimit,
  clearRateLimit,
  extractClientIp,
  recordRateLimitFailure,
} from "@/lib/server/rate-limit";

export async function POST(request: Request) {
  const env = getChatEnv();

  let payload: {
    phone?: string;
    channel?: string;
    code?: string;
    fullName?: string;
    email?: string;
  };
  try {
    payload = (await request.json()) as typeof payload;
  } catch {
    return Response.json({ error: "Payload verifikasi OTP tidak valid." }, { status: 400 });
  }

  const phoneNorm = normalizePhoneNumber(String(payload.phone ?? ""));
  const code = String(payload.code ?? "").replace(/\D/g, "");
  const channel: OtpChannel = payload.channel === "sms" ? "sms" : "whatsapp";

  if (!phoneNorm) {
    return Response.json({ error: "Nomor telepon tidak valid." }, { status: 400 });
  }
  if (code.length < 4) {
    return Response.json({ error: "Masukkan kode OTP yang dikirim." }, { status: 400 });
  }

  const rateKey = await buildRateLimitKey("otp_verify", extractClientIp(request), phoneNorm);
  const rateCheck = await checkRateLimit(env.DB, rateKey, OTP_VERIFY_RATE_LIMIT);
  if (!rateCheck.allowed) {
    const minutes = Math.max(1, Math.ceil(rateCheck.retryAfterSeconds / 60));
    return Response.json(
      {
        error: `Terlalu banyak percobaan verifikasi. Coba lagi dalam ${minutes} menit.`,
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

  const verified = await verifyCustomerOtpCode(env.DB, {
    phoneNorm,
    channel,
    code,
    secret: env.AUTH_SIGNING_SECRET,
  });
  if (!verified.ok) {
    await recordRateLimitFailure(env.DB, rateKey, OTP_VERIFY_RATE_LIMIT);
    return Response.json({ error: verified.error, locked: verified.locked ?? false }, { status: verified.status });
  }

  await clearRateLimit(env.DB, rateKey);

  const existing = await getCustomerAccountByPhone(env.DB, phoneNorm);
  const account = await upsertCustomerAccountByPhone(env.DB, {
    phoneNorm,
    fullName: payload.fullName ?? null,
    email: payload.email ?? null,
  });

  const { setCookieHeader, expiresAt } = await createCustomerAccountSession(
    request,
    env.DB,
    account.id
  );

  return new Response(
    JSON.stringify({
      ok: true,
      isNewAccount: !existing,
      message: existing
        ? "Berhasil masuk ke akun lama Anda."
        : "Akun Celmira berhasil dibuat dengan nomor telepon ini.",
      account: {
        id: account.id,
        phone: account.phoneDisplay,
        phoneNorm: account.phoneNorm,
        fullName: account.fullName,
        email: account.email,
        createdAt: account.createdAt,
      },
      sessionExpiresAt: expiresAt,
    }),
    {
      status: 200,
      headers: {
        "content-type": "application/json",
        "cache-control": "no-store",
        "set-cookie": setCookieHeader,
      },
    }
  );
}
