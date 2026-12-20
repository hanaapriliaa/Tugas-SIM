import type { ChatWorkerEnv } from "./cf-env.ts";
import { ensureCustomerAccountSchema } from "./customer-account-schema.ts";
import { sanitizeDeliveryProfile } from "../customer-profile.ts";
import type { DeliveryDetails } from "../types/tailor.ts";
import {
  buildClearCookieHeader,
  buildSetCookieHeader,
  generateOpaqueToken,
  getCookieFromRequest,
  isSecureRequest,
  sha256Hex,
} from "./auth.ts";

export const CUSTOMER_ACCOUNT_COOKIE = "celmira_account_session";
export const CUSTOMER_ACCOUNT_TTL_MS = 30 * 24 * 60 * 60 * 1000;
export const CUSTOMER_ACCOUNT_COOKIE_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;
export const OTP_CODE_LENGTH = 6;
export const OTP_TTL_MS = 5 * 60 * 1000;
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_RESEND_COOLDOWN_MS = 60 * 1000;

export type OtpChannel = "whatsapp" | "sms";

export type CustomerAccountRecord = {
  id: string;
  phoneNorm: string;
  phoneDisplay: string;
  fullName: string | null;
  whatsapp: string | null;
  email: string | null;
  delivery: DeliveryDetails | null;
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string | null;
  isNewAccount?: boolean;
};

export type OtpDeliveryResult = {
  delivered: boolean;
  mode: "provider" | "local-display";
  message: string;
  devCode?: string;
};

/**
 * Normalisasi nomor telepon Indonesia ke format internasional tanpa tanda "+".
 * Contoh: 0812-3456-7890 -> 628123456789, +62 812 3456 7890 -> 628123456789.
 */
export function normalizePhoneNumber(raw: string): string | null {
  const digits = (raw ?? "").replace(/\D/g, "");
  if (!digits) return null;

  let normalized = digits;
  if (normalized.startsWith("00")) normalized = normalized.slice(2);
  if (normalized.startsWith("0")) normalized = `62${normalized.slice(1)}`;
  else if (normalized.startsWith("8")) normalized = `62${normalized}`;
  if (!normalized.startsWith("62")) {
    // Nomor luar negeri tanpa kode negara tetap diterima bila panjangnya wajar.
    if (normalized.length < 8) return null;
  }

  if (normalized.length < 9 || normalized.length > 16) return null;
  return normalized;
}

export function formatPhoneForDisplay(phoneNorm: string): string {
  if (phoneNorm.startsWith("google:")) return "";
  const digits = (phoneNorm ?? "").replace(/\D/g, "");
  if (digits.startsWith("62") && digits.length > 4) {
    const local = `0${digits.slice(2)}`;
    return local.replace(/(\d{4})(?=\d)/g, "$1 ").trim();
  }
  return digits;
}

function mapAccountRow(row: {
  id: string;
  phone_norm: string;
  full_name: string | null;
  whatsapp: string | null;
  email: string | null;
  delivery_json?: string | null;
  created_at: string;
  updated_at: string;
  last_login_at: string | null;
}): CustomerAccountRecord {
  let delivery: DeliveryDetails | null = null;
  if (row.delivery_json) {
    try {
      delivery = sanitizeDeliveryProfile(JSON.parse(row.delivery_json));
    } catch {
      delivery = null;
    }
  }
  return {
    id: row.id,
    phoneNorm: row.phone_norm,
    phoneDisplay: formatPhoneForDisplay(row.phone_norm),
    fullName: row.full_name,
    whatsapp: row.whatsapp,
    email: row.email,
    delivery,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    lastLoginAt: row.last_login_at,
  };
}

export async function getCustomerAccountByPhone(
  db: D1Database,
  phoneNorm: string
): Promise<CustomerAccountRecord | null> {
  await ensureCustomerAccountSchema(db);
  const row = await db
    .prepare(
      `SELECT id, phone_norm, full_name, whatsapp, email, delivery_json, created_at, updated_at, last_login_at
       FROM customer_accounts WHERE phone_norm = ?`
    )
    .bind(phoneNorm)
    .first<Parameters<typeof mapAccountRow>[0]>();
  return row ? mapAccountRow(row) : null;
}

export async function getCustomerAccountById(
  db: D1Database,
  accountId: string
): Promise<CustomerAccountRecord | null> {
  await ensureCustomerAccountSchema(db);
  const row = await db
    .prepare(
      `SELECT id, phone_norm, full_name, whatsapp, email, delivery_json, created_at, updated_at, last_login_at
       FROM customer_accounts WHERE id = ?`
    )
    .bind(accountId)
    .first<Parameters<typeof mapAccountRow>[0]>();
  return row ? mapAccountRow(row) : null;
}

/**
 * Satu nomor telepon hanya boleh memiliki satu akun. Fungsi ini mengembalikan akun
 * yang sudah ada (tanpa membuat duplikat) atau membuat akun baru bila belum terdaftar.
 */
export async function upsertCustomerAccountByPhone(
  db: D1Database,
  params: {
    phoneNorm: string;
    fullName?: string | null;
    whatsapp?: string | null;
    email?: string | null;
    delivery?: DeliveryDetails | null;
    now?: Date;
  }
): Promise<CustomerAccountRecord> {
  await ensureCustomerAccountSchema(db);
  const nowIso = (params.now ?? new Date()).toISOString();
  const existing = await getCustomerAccountByPhone(db, params.phoneNorm);

  const cleanName = params.fullName?.trim() || null;
  const cleanWhatsapp = params.whatsapp?.trim() || null;
  const cleanEmail = params.email?.trim() || null;
  const cleanDelivery = sanitizeDeliveryProfile(params.delivery);
  const deliveryJson = cleanDelivery ? JSON.stringify(cleanDelivery) : null;

  if (existing) {
    await db
      .prepare(
        `UPDATE customer_accounts
         SET full_name = COALESCE(?, full_name),
             whatsapp = COALESCE(?, whatsapp),
             email = COALESCE(?, email),
             delivery_json = COALESCE(?, delivery_json),
             updated_at = ?,
             last_login_at = ?
         WHERE id = ?`
      )
      .bind(
        cleanName,
        cleanWhatsapp,
        cleanEmail,
        deliveryJson,
        nowIso,
        nowIso,
        existing.id
      )
      .run();
    return {
      ...existing,
      fullName: existing.fullName ?? cleanName,
      whatsapp: existing.whatsapp ?? cleanWhatsapp,
      email: existing.email ?? cleanEmail,
      delivery: existing.delivery ?? cleanDelivery,
      updatedAt: nowIso,
      lastLoginAt: nowIso,
      isNewAccount: false,
    };
  }

  const id = `acct-${crypto.randomUUID()}`;
  await db
    .prepare(
      `INSERT INTO customer_accounts
         (id, phone_norm, full_name, whatsapp, email, delivery_json, created_at, updated_at, last_login_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(phone_norm) DO NOTHING`
    )
    .bind(
      id,
      params.phoneNorm,
      cleanName,
      cleanWhatsapp,
      cleanEmail,
      deliveryJson,
      nowIso,
      nowIso,
      nowIso
    )
    .run();

  const created = await getCustomerAccountByPhone(db, params.phoneNorm);
  if (!created) {
    throw new Error("Gagal membuat akun pelanggan.");
  }
  return { ...created, isNewAccount: created.id === id };
}

export async function createCustomerAccountSession(
  request: Request,
  db: D1Database,
  accountId: string
): Promise<{ setCookieHeader: string; expiresAt: string }> {
  await ensureCustomerAccountSchema(db);
  const rawToken = generateOpaqueToken(32);
  const tokenHash = await sha256Hex(rawToken);
  const id = `acsess-${crypto.randomUUID()}`;
  const now = new Date();
  const createdAt = now.toISOString();
  const expiresAt = new Date(now.getTime() + CUSTOMER_ACCOUNT_TTL_MS).toISOString();

  await db
    .prepare(
      `INSERT INTO customer_account_sessions
         (id, account_id, token_hash, created_at, last_seen_at, expires_at, revoked_at)
       VALUES (?, ?, ?, ?, ?, ?, NULL)`
    )
    .bind(id, accountId, tokenHash, createdAt, createdAt, expiresAt)
    .run();

  return {
    expiresAt,
    setCookieHeader: buildSetCookieHeader(CUSTOMER_ACCOUNT_COOKIE, rawToken, {
      maxAge: CUSTOMER_ACCOUNT_COOKIE_MAX_AGE_SECONDS,
      secure: isSecureRequest(request),
    }),
  };
}

export async function getCustomerAccountSession(
  request: Request,
  db: D1Database
): Promise<CustomerAccountRecord | null> {
  await ensureCustomerAccountSchema(db);
  const rawToken = getCookieFromRequest(request, CUSTOMER_ACCOUNT_COOKIE);
  if (!rawToken || rawToken.length < 32) return null;

  const tokenHash = await sha256Hex(rawToken);
  const nowIso = new Date().toISOString();
  const row = await db
    .prepare(
      `SELECT a.id, a.phone_norm, a.full_name, a.whatsapp, a.email, a.delivery_json,
              a.created_at, a.updated_at, a.last_login_at, s.id AS session_id
       FROM customer_account_sessions s
       INNER JOIN customer_accounts a ON a.id = s.account_id
       WHERE s.token_hash = ? AND s.revoked_at IS NULL AND s.expires_at > ?`
    )
    .bind(tokenHash, nowIso)
    .first<Parameters<typeof mapAccountRow>[0] & { session_id: string }>();

  if (!row) return null;

  try {
    await db
      .prepare(`UPDATE customer_account_sessions SET last_seen_at = ? WHERE id = ?`)
      .bind(nowIso, row.session_id)
      .run();
  } catch {
    // Abaikan kegagalan pembaruan last_seen_at.
  }

  return mapAccountRow(row);
}

export async function revokeCustomerAccountSession(
  request: Request,
  db: D1Database
): Promise<string> {
  const rawToken = getCookieFromRequest(request, CUSTOMER_ACCOUNT_COOKIE);
  if (rawToken && rawToken.length >= 32) {
    try {
      const tokenHash = await sha256Hex(rawToken);
      await db
        .prepare(`UPDATE customer_account_sessions SET revoked_at = ? WHERE token_hash = ?`)
        .bind(new Date().toISOString(), tokenHash)
        .run();
    } catch {
      // Abaikan bila tabel sesi belum siap.
    }
  }
  return buildClearCookieHeader(CUSTOMER_ACCOUNT_COOKIE, isSecureRequest(request));
}

function generateOtpCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(4));
  const num = new DataView(bytes.buffer).getUint32(0) % 1_000_000;
  return num.toString().padStart(OTP_CODE_LENGTH, "0");
}

async function hashOtpCode(phoneNorm: string, code: string, secret?: string): Promise<string> {
  return sha256Hex(`${phoneNorm}|${code}|${secret ?? "celmira-otp-v1"}`);
}

export async function requestCustomerOtpCode(
  db: D1Database,
  params: {
    phoneNorm: string;
    channel: OtpChannel;
    now?: Date;
    secret?: string;
  }
): Promise<
  | { ok: true; code: string; expiresAt: string }
  | { ok: false; status: number; error: string; retryAfterSeconds?: number }
> {
  await ensureCustomerAccountSchema(db);
  const now = params.now ?? new Date();
  const nowIso = now.toISOString();

  // Batasi pengiriman ulang terlalu cepat untuk nomor yang sama.
  const latest = await db
    .prepare(
      `SELECT created_at FROM customer_otp_challenges
       WHERE phone_norm = ? AND consumed_at IS NULL
       ORDER BY created_at DESC LIMIT 1`
    )
    .bind(params.phoneNorm)
    .first<{ created_at: string }>();
  if (latest) {
    const elapsed = now.getTime() - Date.parse(latest.created_at);
    if (Number.isFinite(elapsed) && elapsed < OTP_RESEND_COOLDOWN_MS) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((OTP_RESEND_COOLDOWN_MS - elapsed) / 1000)
      );
      return {
        ok: false,
        status: 429,
        error: `Mohon tunggu ${retryAfterSeconds} detik sebelum meminta kode baru.`,
        retryAfterSeconds,
      };
    }
  }

  // Bersihkan tantangan kedaluwarsa lama agar tabel tetap ringan.
  await db
    .prepare(`DELETE FROM customer_otp_challenges WHERE expires_at < ?`)
    .bind(nowIso)
    .run()
    .catch(() => undefined);

  const code = generateOtpCode();
  const codeHash = await hashOtpCode(params.phoneNorm, code, params.secret);
  const expiresAt = new Date(now.getTime() + OTP_TTL_MS).toISOString();
  await db
    .prepare(
      `INSERT INTO customer_otp_challenges
         (id, phone_norm, channel, code_hash, attempts, max_attempts, consumed_at, expires_at, created_at)
       VALUES (?, ?, ?, ?, 0, ?, NULL, ?, ?)`
    )
    .bind(
      `otp-${crypto.randomUUID()}`,
      params.phoneNorm,
      params.channel,
      codeHash,
      OTP_MAX_ATTEMPTS,
      expiresAt,
      nowIso
    )
    .run();

  return {
    ok: true,
    code,
    expiresAt,
  };
}

export async function verifyCustomerOtpCode(
  db: D1Database,
  params: {
    phoneNorm: string;
    channel: OtpChannel;
    code: string;
    now?: Date;
    secret?: string;
  }
): Promise<{ ok: true } | { ok: false; status: number; error: string; locked?: boolean }> {
  await ensureCustomerAccountSchema(db);
  const now = params.now ?? new Date();
  const nowIso = now.toISOString();
  const cleanCode = params.code.replace(/\D/g, "");

  const challenge = await db
    .prepare(
      `SELECT id, channel, code_hash, attempts, max_attempts, expires_at
       FROM customer_otp_challenges
       WHERE phone_norm = ? AND consumed_at IS NULL
       ORDER BY created_at DESC LIMIT 1`
    )
    .bind(params.phoneNorm)
    .first<{
      id: string;
      channel: OtpChannel;
      code_hash: string;
      attempts: number;
      max_attempts: number;
      expires_at: string;
    }>();

  if (!challenge) {
    return {
      ok: false,
      status: 400,
      error: "Kode OTP tidak ditemukan. Silakan minta kode baru.",
    };
  }

  if (Date.parse(challenge.expires_at) <= now.getTime()) {
    return {
      ok: false,
      status: 400,
      error: "Kode OTP sudah kedaluwarsa. Silakan minta kode baru.",
    };
  }

  if (Number(challenge.attempts) >= Number(challenge.max_attempts)) {
    return {
      ok: false,
      status: 429,
      locked: true,
      error: "Terlalu banyak percobaan. Silakan minta kode baru.",
    };
  }

  const expected = await hashOtpCode(params.phoneNorm, cleanCode, params.secret);
  if (expected !== challenge.code_hash) {
    const nextAttempts = Number(challenge.attempts) + 1;
    await db
      .prepare(`UPDATE customer_otp_challenges SET attempts = ? WHERE id = ?`)
      .bind(nextAttempts, challenge.id)
      .run();
    const remaining = Math.max(0, Number(challenge.max_attempts) - nextAttempts);
    return {
      ok: false,
      status: 400,
      error:
        remaining > 0
          ? `Kode OTP salah. Sisa percobaan: ${remaining}.`
          : "Kode OTP salah dan batas percobaan tercapai. Silakan minta kode baru.",
    };
  }

  await db
    .prepare(`UPDATE customer_otp_challenges SET consumed_at = ? WHERE id = ?`)
    .bind(nowIso, challenge.id)
    .run();

  return { ok: true };
}

/**
 * Mode tampilan OTP lokal hanya diizinkan pada build pengembangan.
 * `import.meta.env.PROD` diganti oleh Vite saat build. Bila status build tidak
 * diketahui (mis. dijalankan langsung di Node), kita gagal-tertutup dan
 * menganggapnya produksi agar kode OTP tidak pernah bocor ke klien.
 */
export function isLocalOtpDisplayAllowed(): boolean {
  try {
    return import.meta.env.PROD !== true;
  } catch {
    return false;
  }
}

type OtpDeliveryEnv = Pick<
  ChatWorkerEnv,
  | "OTP_DELIVERY_WEBHOOK_URL"
  | "OTP_DELIVERY_WEBHOOK_TOKEN"
  | "FONNTE_TOKEN"
  | "TWILIO_ACCOUNT_SID"
  | "TWILIO_AUTH_TOKEN"
  | "TWILIO_FROM_NUMBER"
  | "TWILIO_WHATSAPP_FROM"
>;

function buildOtpMessage(code: string): string {
  return `Kode OTP Celmira Tailor Anda adalah ${code}. Berlaku selama 10 menit. Jangan bagikan kode ini kepada siapa pun.`;
}

async function sendViaFonnte(
  token: string,
  phoneNorm: string,
  code: string
): Promise<OtpDeliveryResult> {
  try {
    const form = new URLSearchParams();
    form.set("target", phoneNorm);
    form.set("message", buildOtpMessage(code));
    form.set("countryCode", "62");

    const res = await fetch("https://api.fonnte.com/send", {
      method: "POST",
      headers: {
        authorization: token,
        "content-type": "application/x-www-form-urlencoded",
      },
      body: form.toString(),
    });
    if (!res.ok) {
      return {
        delivered: false,
        mode: "provider",
        message: `Penyedia WhatsApp (Fonnte) menolak permintaan (status ${res.status}).`,
      };
    }
    const data = (await res.json().catch(() => null)) as { status?: boolean; reason?: string } | null;
    if (data && data.status === false) {
      return {
        delivered: false,
        mode: "provider",
        message: data.reason || "Gagal mengirim OTP melalui WhatsApp (Fonnte).",
      };
    }
    return {
      delivered: true,
      mode: "provider",
      message: "Kode OTP dikirim melalui WhatsApp.",
    };
  } catch {
    return {
      delivered: false,
      mode: "provider",
      message: "Gagal menghubungi penyedia WhatsApp (Fonnte). Silakan coba lagi.",
    };
  }
}

async function sendViaTwilio(
  env: OtpDeliveryEnv,
  phoneNorm: string,
  code: string,
  channel: OtpChannel
): Promise<OtpDeliveryResult> {
  const sid = env.TWILIO_ACCOUNT_SID?.trim();
  const authToken = env.TWILIO_AUTH_TOKEN?.trim();
  const toE164 = phoneNorm.startsWith("+") ? phoneNorm : `+${phoneNorm}`;
  const from =
    channel === "whatsapp"
      ? env.TWILIO_WHATSAPP_FROM?.trim() || "whatsapp:+14155238886"
      : env.TWILIO_FROM_NUMBER?.trim();

  if (!sid || !authToken || !from) {
    return {
      delivered: false,
      mode: "provider",
      message: `Konfigurasi Twilio untuk ${channel === "whatsapp" ? "WhatsApp" : "SMS"} belum lengkap.`,
    };
  }

  try {
    const form = new URLSearchParams();
    form.set("To", channel === "whatsapp" ? `whatsapp:${toE164}` : toE164);
    form.set("From", channel === "whatsapp" && !from.startsWith("whatsapp:") ? `whatsapp:${from}` : from);
    form.set("Body", buildOtpMessage(code));

    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: "POST",
      headers: {
        authorization: `Basic ${btoa(`${sid}:${authToken}`)}`,
        "content-type": "application/x-www-form-urlencoded",
      },
      body: form.toString(),
    });
    if (!res.ok) {
      return {
        delivered: false,
        mode: "provider",
        message: `Penyedia ${channel === "whatsapp" ? "WhatsApp" : "SMS"} (Twilio) menolak permintaan (status ${res.status}).`,
      };
    }
    return {
      delivered: true,
      mode: "provider",
      message: `Kode OTP dikirim melalui ${channel === "whatsapp" ? "WhatsApp" : "SMS"}.`,
    };
  } catch {
    return {
      delivered: false,
      mode: "provider",
      message: "Gagal menghubungi penyedia OTP (Twilio). Silakan coba lagi.",
    };
  }
}

/**
 * Kirim kode OTP melalui penyedia WhatsApp/SMS yang dikonfigurasi admin
 * (Fonnte untuk WhatsApp, Twilio untuk SMS/WhatsApp, atau webhook kustom).
 * Bila belum ada penyedia yang dikonfigurasi DAN build masih pengembangan,
 * kode dikembalikan sebagai mode lokal (ditampilkan di UI).
 */
export async function deliverCustomerOtpCode(
  env: OtpDeliveryEnv,
  params: {
    phoneNorm: string;
    phoneDisplay: string;
    code: string;
    channel: OtpChannel;
    /** Hanya untuk pengujian; default mengikuti status build. */
    allowLocalDisplay?: boolean;
  }
): Promise<OtpDeliveryResult> {
  const fonnteToken = env.FONNTE_TOKEN?.trim();
  if (params.channel === "whatsapp" && fonnteToken) {
    return sendViaFonnte(fonnteToken, params.phoneNorm, params.code);
  }

  const twilioSid = env.TWILIO_ACCOUNT_SID?.trim();
  const twilioAuth = env.TWILIO_AUTH_TOKEN?.trim();
  if (twilioSid && twilioAuth) {
    if (params.channel === "sms" && env.TWILIO_FROM_NUMBER?.trim()) {
      return sendViaTwilio(env, params.phoneNorm, params.code, "sms");
    }
    if (params.channel === "whatsapp" && env.TWILIO_WHATSAPP_FROM?.trim()) {
      return sendViaTwilio(env, params.phoneNorm, params.code, "whatsapp");
    }
  }

  const webhookUrl = env.OTP_DELIVERY_WEBHOOK_URL?.trim();
  if (!webhookUrl) {
    const allowLocalDisplay = params.allowLocalDisplay ?? isLocalOtpDisplayAllowed();
    if (!allowLocalDisplay) {
      return {
        delivered: false,
        mode: "provider",
        message:
          "Pengiriman OTP belum dikonfigurasi pada server produksi. Hubungi admin Celmira.",
      };
    }
    return {
      delivered: false,
      mode: "local-display",
      message:
        "Pengiriman WhatsApp/SMS belum dikonfigurasi (OTP_DELIVERY_WEBHOOK_URL). Mode pengembangan lokal: kode ditampilkan di layar.",
      devCode: params.code,
    };
  }

  try {
    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(env.OTP_DELIVERY_WEBHOOK_TOKEN?.trim()
          ? { authorization: `Bearer ${env.OTP_DELIVERY_WEBHOOK_TOKEN.trim()}` }
          : {}),
      },
      body: JSON.stringify({
        phone: params.phoneNorm,
        phoneDisplay: params.phoneDisplay,
        channel: params.channel,
        code: params.code,
        purpose: "celmira-customer-login",
      }),
    });
    if (!res.ok) {
      return {
        delivered: false,
        mode: "provider",
        message: `Penyedia OTP menolak permintaan (status ${res.status}). Silakan coba lagi.`,
      };
    }
    return {
      delivered: true,
      mode: "provider",
      message: `Kode OTP dikirim melalui ${params.channel === "whatsapp" ? "WhatsApp" : "SMS"}.`,
    };
  } catch {
    return {
      delivered: false,
      mode: "provider",
      message: "Gagal menghubungi penyedia OTP. Silakan coba lagi.",
    };
  }
}


export async function upsertCustomerAccountByGoogle(
  db: D1Database,
  params: {
    googleSub: string;
    email: string;
    fullName?: string | null;
  }
): Promise<CustomerAccountRecord> {
  await ensureCustomerAccountSchema(db);
  const now = new Date().toISOString();
  const googlePhoneKey = `google:${params.googleSub}`;
  const cleanEmail = params.email.trim().toLowerCase();
  const cleanName = params.fullName?.trim() || null;

  const existing = await db
    .prepare(
      `SELECT id, phone_norm, full_name, whatsapp, email, delivery_json, created_at, updated_at, last_login_at
       FROM customer_accounts
       WHERE LOWER(email) = ? OR phone_norm = ?
       LIMIT 1`
    )
    .bind(cleanEmail, googlePhoneKey)
    .first<{
      id: string;
      phone_norm: string;
      full_name: string | null;
      whatsapp: string | null;
      email: string | null;
      delivery_json: string | null;
      created_at: string;
      updated_at: string;
      last_login_at: string | null;
    }>();

  if (existing) {
    const nextName = existing.full_name || cleanName;
    const nextEmail = existing.email || cleanEmail;
    await db
      .prepare(
        `UPDATE customer_accounts
         SET full_name = ?, email = ?, updated_at = ?, last_login_at = ?
         WHERE id = ?`
      )
      .bind(nextName, nextEmail, now, now, existing.id)
      .run();

    const updated = await getCustomerAccountById(db, existing.id);
    if (!updated) throw new Error("Gagal memuat akun pelanggan setelah update Google.");
    return { ...updated, isNewAccount: false };
  }

  const id = crypto.randomUUID();
  await db
    .prepare(
      `INSERT INTO customer_accounts
        (id, phone_norm, full_name, whatsapp, email, created_at, updated_at, last_login_at)
       VALUES (?, ?, ?, NULL, ?, ?, ?, ?)`
    )
    .bind(id, googlePhoneKey, cleanName, cleanEmail, now, now, now)
    .run();

  const created = await getCustomerAccountById(db, id);
  if (!created) throw new Error("Gagal membuat akun pelanggan Google.");
  return { ...created, isNewAccount: true };
}
