/**
 * Validasi kunci idempotensi pengajuan pesanan.
 *
 * Kunci dibuat sekali oleh klien untuk satu pengajuan tertunda, lalu dipakai
 * ulang pada setiap percobaan ulang (termasuk setelah verifikasi OTP). Server
 * memakai kunci ini agar klik berulang tidak membuat pesanan ganda.
 */

export const SUBMISSION_KEY_MIN_LENGTH = 8;
export const SUBMISSION_KEY_MAX_LENGTH = 128;

/** Karakter aman: huruf, angka, titik, garis bawah, titik dua, dan tanda hubung. */
const SUBMISSION_KEY_PATTERN = /^[A-Za-z0-9._:-]+$/;

export type SubmissionKeyParseResult =
  | { ok: true; key: string | null }
  | { ok: false; error: string };

/**
 * Mengembalikan kunci yang sudah dirapikan, `null` bila tidak dikirim, atau
 * pesan galat bila bentuknya tidak valid. Kunci yang tidak valid ditolak agar
 * tidak masuk ke indeks unik dengan nilai aneh.
 */
export function parseSubmissionKey(raw: unknown): SubmissionKeyParseResult {
  if (raw === null || raw === undefined) {
    return { ok: true, key: null };
  }
  if (typeof raw !== "string") {
    return { ok: false, error: "Kunci pengajuan pesanan tidak valid." };
  }

  const key = raw.trim();
  if (!key) {
    return { ok: true, key: null };
  }
  if (key.length < SUBMISSION_KEY_MIN_LENGTH || key.length > SUBMISSION_KEY_MAX_LENGTH) {
    return {
      ok: false,
      error: `Kunci pengajuan pesanan harus ${SUBMISSION_KEY_MIN_LENGTH}-${SUBMISSION_KEY_MAX_LENGTH} karakter.`,
    };
  }
  if (!SUBMISSION_KEY_PATTERN.test(key)) {
    return {
      ok: false,
      error: "Kunci pengajuan pesanan mengandung karakter yang tidak diizinkan.",
    };
  }
  return { ok: true, key };
}
