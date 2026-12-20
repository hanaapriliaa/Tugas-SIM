import { detectImageMimeFromBytes } from "./attachment-storage.ts";

export const MAX_BANNER_COUNT = 8;
export const MAX_BANNER_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB
export const MAX_BANNER_ALT_LENGTH = 120;
export const ALLOWED_BANNER_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export type SiteBannerRecord = {
  id: string;
  imageKey: string;
  imageUrl: string;
  altText: string;
  linkPath: string | null;
  sortOrder: number;
  isActive: boolean;
  startAt: string | null;
  endAt: string | null;
  createdAt: string;
  updatedAt: string;
};

type BannerRow = {
  id: string;
  image_key: string;
  alt_text: string;
  link_path: string | null;
  sort_order: number;
  is_active: number;
  start_at: string | null;
  end_at: string | null;
  created_at: string;
  updated_at: string;
};

const ensuredDbs = new WeakSet<D1Database>();

export async function ensureBannerSchema(db: D1Database): Promise<void> {
  if (ensuredDbs.has(db)) return;
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS site_banners (
        id TEXT PRIMARY KEY,
        image_key TEXT NOT NULL UNIQUE,
        alt_text TEXT NOT NULL,
        link_path TEXT,
        sort_order INTEGER NOT NULL DEFAULT 0,
        is_active INTEGER NOT NULL DEFAULT 1,
        start_at TEXT,
        end_at TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`
    )
    .run();
  await db
    .prepare(
      `CREATE INDEX IF NOT EXISTS idx_site_banners_active_order
       ON site_banners(is_active, sort_order ASC, created_at ASC)`
    )
    .run();
  ensuredDbs.add(db);
}

function mapBannerRow(row: BannerRow): SiteBannerRecord {
  return {
    id: row.id,
    imageKey: row.image_key,
    imageUrl: `/api/site/banners/${encodeURIComponent(row.id)}/image`,
    altText: row.alt_text,
    linkPath: row.link_path,
    sortOrder: row.sort_order,
    isActive: row.is_active === 1,
    startAt: row.start_at,
    endAt: row.end_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function validateBannerLinkPath(
  raw: string | null | undefined
): { ok: true; value: string | null } | { ok: false; error: string } {
  if (raw === null || raw === undefined || raw.trim() === "") {
    return { ok: true, value: null };
  }
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return {
      ok: false,
      error: "Tujuan link harus berupa path internal yang diawali '/' dan bukan '//'.",
    };
  }
  return { ok: true, value: trimmed };
}

export function validateBannerAltText(
  raw: string | null | undefined
): { ok: true; value: string } | { ok: false; error: string } {
  const trimmed = (raw ?? "").trim();
  if (!trimmed) {
    return { ok: false, error: "Alt text poster wajib diisi." };
  }
  if (trimmed.length > MAX_BANNER_ALT_LENGTH) {
    return {
      ok: false,
      error: `Alt text maksimal ${MAX_BANNER_ALT_LENGTH} karakter.`,
    };
  }
  return { ok: true, value: trimmed };
}

export function validateBannerImageBytes(
  bytes: Uint8Array
): { ok: true; mimeType: "image/jpeg" | "image/png" | "image/webp" } | { ok: false; error: string } {
  if (bytes.byteLength === 0) {
    return { ok: false, error: "File gambar poster kosong." };
  }
  if (bytes.byteLength > MAX_BANNER_IMAGE_BYTES) {
    return {
      ok: false,
      error: "Ukuran gambar poster maksimal 2 MB.",
    };
  }
  const detected = detectImageMimeFromBytes(bytes);
  if (!detected || !ALLOWED_BANNER_MIME_TYPES.has(detected)) {
    return {
      ok: false,
      error: "Format gambar harus JPG, PNG, atau WEBP.",
    };
  }
  return {
    ok: true,
    mimeType: detected as "image/jpeg" | "image/png" | "image/webp",
  };
}

export function isBannerWithinSchedule(
  banner: Pick<SiteBannerRecord, "isActive" | "startAt" | "endAt">,
  nowIso: string = new Date().toISOString()
): boolean {
  if (!banner.isActive) return false;
  if (banner.startAt && banner.startAt > nowIso) return false;
  if (banner.endAt && banner.endAt < nowIso) return false;
  return true;
}

export async function listActiveBannersInDb(
  db: D1Database,
  nowIso: string = new Date().toISOString()
): Promise<SiteBannerRecord[]> {
  await ensureBannerSchema(db);
  const res = await db
    .prepare(
      `SELECT id, image_key, alt_text, link_path, sort_order, is_active, start_at, end_at, created_at, updated_at
       FROM site_banners
       WHERE is_active = 1
       ORDER BY sort_order ASC, created_at ASC`
    )
    .all<BannerRow>();

  return (res.results ?? [])
    .map(mapBannerRow)
    .filter((b) => isBannerWithinSchedule(b, nowIso));
}

export async function listAllBannersInDb(db: D1Database): Promise<SiteBannerRecord[]> {
  await ensureBannerSchema(db);
  const res = await db
    .prepare(
      `SELECT id, image_key, alt_text, link_path, sort_order, is_active, start_at, end_at, created_at, updated_at
       FROM site_banners
       ORDER BY sort_order ASC, created_at ASC`
    )
    .all<BannerRow>();

  return (res.results ?? []).map(mapBannerRow);
}

export async function getBannerByIdInDb(
  db: D1Database,
  bannerId: string
): Promise<SiteBannerRecord | null> {
  await ensureBannerSchema(db);
  const row = await db
    .prepare(
      `SELECT id, image_key, alt_text, link_path, sort_order, is_active, start_at, end_at, created_at, updated_at
       FROM site_banners
       WHERE id = ?`
    )
    .bind(bannerId)
    .first<BannerRow>();
  return row ? mapBannerRow(row) : null;
}

export async function createBannerInDb(
  db: D1Database,
  input: {
    imageKey: string;
    altText: string;
    linkPath?: string | null;
    isActive?: boolean;
    startAt?: string | null;
    endAt?: string | null;
  }
): Promise<{ ok: true; banner: SiteBannerRecord } | { ok: false; status: number; error: string }> {
  await ensureBannerSchema(db);
  const countRow = await db
    .prepare(`SELECT COUNT(*) AS cnt FROM site_banners`)
    .first<{ cnt: number }>();
  if ((countRow?.cnt ?? 0) >= MAX_BANNER_COUNT) {
    return {
      ok: false,
      status: 400,
      error: `Maksimal ${MAX_BANNER_COUNT} banner poster.`,
    };
  }

  const altCheck = validateBannerAltText(input.altText);
  if (!altCheck.ok) return { ok: false, status: 400, error: altCheck.error };

  const linkCheck = validateBannerLinkPath(input.linkPath);
  if (!linkCheck.ok) return { ok: false, status: 400, error: linkCheck.error };

  const imageKey = input.imageKey.trim();
  if (!imageKey) {
    return { ok: false, status: 400, error: "Gambar poster wajib diunggah." };
  }

  const maxOrderRow = await db
    .prepare(`SELECT COALESCE(MAX(sort_order), -1) AS max_order FROM site_banners`)
    .first<{ max_order: number }>();
  const nextOrder = (maxOrderRow?.max_order ?? -1) + 1;
  const nowIso = new Date().toISOString();
  const id = `bnr_${crypto.randomUUID()}`;

  await db
    .prepare(
      `INSERT INTO site_banners (
         id, image_key, alt_text, link_path, sort_order, is_active, start_at, end_at, created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      id,
      imageKey,
      altCheck.value,
      linkCheck.value,
      nextOrder,
      input.isActive === false ? 0 : 1,
      input.startAt?.trim() || null,
      input.endAt?.trim() || null,
      nowIso,
      nowIso
    )
    .run();

  const created = await getBannerByIdInDb(db, id);
  return { ok: true, banner: created! };
}

export async function updateBannerInDb(
  db: D1Database,
  bannerId: string,
  input: {
    imageKey?: string;
    altText?: string;
    linkPath?: string | null;
    isActive?: boolean;
    startAt?: string | null;
    endAt?: string | null;
  }
): Promise<{ ok: true; banner: SiteBannerRecord } | { ok: false; status: number; error: string }> {
  await ensureBannerSchema(db);
  const existing = await getBannerByIdInDb(db, bannerId);
  if (!existing) {
    return { ok: false, status: 404, error: "Banner tidak ditemukan." };
  }

  const nextAlt =
    input.altText !== undefined ? validateBannerAltText(input.altText) : { ok: true as const, value: existing.altText };
  if (!nextAlt.ok) return { ok: false, status: 400, error: nextAlt.error };

  const nextLink =
    input.linkPath !== undefined ? validateBannerLinkPath(input.linkPath) : { ok: true as const, value: existing.linkPath };
  if (!nextLink.ok) return { ok: false, status: 400, error: nextLink.error };

  const nextImageKey = input.imageKey?.trim() || existing.imageKey;
  const nextActive = input.isActive !== undefined ? input.isActive : existing.isActive;
  const nextStartAt = input.startAt !== undefined ? input.startAt?.trim() || null : existing.startAt;
  const nextEndAt = input.endAt !== undefined ? input.endAt?.trim() || null : existing.endAt;
  const nowIso = new Date().toISOString();

  await db
    .prepare(
      `UPDATE site_banners
          SET image_key = ?,
              alt_text = ?,
              link_path = ?,
              is_active = ?,
              start_at = ?,
              end_at = ?,
              updated_at = ?
        WHERE id = ?`
    )
    .bind(
      nextImageKey,
      nextAlt.value,
      nextLink.value,
      nextActive ? 1 : 0,
      nextStartAt,
      nextEndAt,
      nowIso,
      bannerId
    )
    .run();

  const updated = await getBannerByIdInDb(db, bannerId);
  return { ok: true, banner: updated! };
}

export async function deleteBannerInDb(
  db: D1Database,
  bucket: R2Bucket,
  bannerId: string
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  await ensureBannerSchema(db);
  const existing = await getBannerByIdInDb(db, bannerId);
  if (!existing) {
    return { ok: false, status: 404, error: "Banner tidak ditemukan." };
  }

  await db.prepare(`DELETE FROM site_banners WHERE id = ?`).bind(bannerId).run();
  try {
    await bucket.delete(existing.imageKey);
  } catch {
    // Abaikan jika objek R2 sudah tidak ada
  }
  return { ok: true };
}

export async function reorderBannersInDb(
  db: D1Database,
  orderedIds: string[]
): Promise<SiteBannerRecord[]> {
  await ensureBannerSchema(db);
  const nowIso = new Date().toISOString();
  for (let i = 0; i < orderedIds.length; i += 1) {
    await db
      .prepare(`UPDATE site_banners SET sort_order = ?, updated_at = ? WHERE id = ?`)
      .bind(i, nowIso, orderedIds[i])
      .run();
  }
  return listAllBannersInDb(db);
}
