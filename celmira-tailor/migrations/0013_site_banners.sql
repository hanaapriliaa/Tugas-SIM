-- Celmira Tailor — Site Banners (Cloudflare D1 + R2)

CREATE TABLE IF NOT EXISTS site_banners (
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
);

CREATE INDEX IF NOT EXISTS idx_site_banners_active_order
  ON site_banners(is_active, sort_order ASC, created_at ASC);
