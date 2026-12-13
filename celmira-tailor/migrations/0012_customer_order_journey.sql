-- Fondasi Status Pesanan pelanggan enam tahap.
-- Migrasi non-destruktif: hanya menambah tabel penawaran per bagian dan event
-- log. Tabel orders lama tidak diubah dan tetap menyimpan payload lengkap.

CREATE TABLE IF NOT EXISTS order_quote_sections (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  section TEXT NOT NULL CHECK (section IN ('design', 'schedule', 'price')),
  version INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('menunggu_persetujuan', 'disetujui', 'perlu_revisi', 'digantikan')),
  content_json TEXT NOT NULL,
  customer_note TEXT,
  responded_at TEXT,
  created_by TEXT NOT NULL CHECK (created_by IN ('admin', 'system')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_quote_sections_version
  ON order_quote_sections(order_id, section, version);

CREATE UNIQUE INDEX IF NOT EXISTS idx_quote_sections_active
  ON order_quote_sections(order_id, section)
  WHERE status <> 'digantikan';

CREATE INDEX IF NOT EXISTS idx_quote_sections_order
  ON order_quote_sections(order_id, section, version DESC);

CREATE TABLE IF NOT EXISTS order_events (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  type TEXT NOT NULL,
  stage INTEGER CHECK (stage IS NULL OR (stage >= 1 AND stage <= 6)),
  actor TEXT NOT NULL CHECK (actor IN ('customer', 'admin', 'system')),
  note TEXT NOT NULL,
  metadata_json TEXT,
  created_at TEXT NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_order_events_order
  ON order_events(order_id, created_at);

-- Backfill penawaran lama: satu penawaran harga lama dipetakan ke bagian price.
-- Desain dan jadwal dianggap sudah disetujui karena dulu disetujui satu paket.
INSERT INTO order_quote_sections (
  id, order_id, section, version, status, content_json, customer_note,
  responded_at, created_by, created_at, updated_at
)
SELECT
  'legacy-design-' || o.id,
  o.id,
  'design',
  1,
  CASE json_extract(o.payload_json, '$.invoice.quoteStatus')
    WHEN 'disetujui' THEN 'disetujui'
    WHEN 'ditolak' THEN 'perlu_revisi'
    ELSE 'menunggu_persetujuan'
  END,
  json_object(
    'title', json_extract(o.payload_json, '$.designTitle'),
    'summary', COALESCE(json_extract(o.payload_json, '$.designTitle'), '')
  ),
  NULL,
  json_extract(o.payload_json, '$.invoice.quoteRespondedAt'),
  'system',
  COALESCE(json_extract(o.payload_json, '$.invoice.quoteSentAt'), o.created_at),
  o.updated_at
FROM orders o
WHERE json_extract(o.payload_json, '$.invoice.tailoringFee') IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM order_quote_sections q
    WHERE q.order_id = o.id AND q.section = 'design'
  );

INSERT INTO order_quote_sections (
  id, order_id, section, version, status, content_json, customer_note,
  responded_at, created_by, created_at, updated_at
)
SELECT
  'legacy-schedule-' || o.id,
  o.id,
  'schedule',
  1,
  CASE json_extract(o.payload_json, '$.invoice.quoteStatus')
    WHEN 'disetujui' THEN 'disetujui'
    WHEN 'ditolak' THEN 'perlu_revisi'
    ELSE 'menunggu_persetujuan'
  END,
  json_object(
    'targetDate', json_extract(o.payload_json, '$.targetDate'),
    'estimatedCompletionDate', COALESCE(
      json_extract(o.payload_json, '$.estimatedCompletionDate'),
      json_extract(o.payload_json, '$.targetDate')
    )
  ),
  NULL,
  json_extract(o.payload_json, '$.invoice.quoteRespondedAt'),
  'system',
  COALESCE(json_extract(o.payload_json, '$.invoice.quoteSentAt'), o.created_at),
  o.updated_at
FROM orders o
WHERE json_extract(o.payload_json, '$.invoice.tailoringFee') IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM order_quote_sections q
    WHERE q.order_id = o.id AND q.section = 'schedule'
  );

INSERT INTO order_quote_sections (
  id, order_id, section, version, status, content_json, customer_note,
  responded_at, created_by, created_at, updated_at
)
SELECT
  'legacy-price-' || o.id,
  o.id,
  'price',
  1,
  CASE json_extract(o.payload_json, '$.invoice.quoteStatus')
    WHEN 'disetujui' THEN 'disetujui'
    WHEN 'ditolak' THEN 'perlu_revisi'
    ELSE 'menunggu_persetujuan'
  END,
  json_object(
    'tailoringFee', json_extract(o.payload_json, '$.invoice.tailoringFee'),
    'shippingFee', json_extract(o.payload_json, '$.invoice.shippingFee'),
    'totalAmount', COALESCE(json_extract(o.payload_json, '$.invoice.tailoringFee'), 0)
      + COALESCE(json_extract(o.payload_json, '$.invoice.shippingFee'), 0),
    'paymentMethod', 'qris'
  ),
  json_extract(o.payload_json, '$.invoice.quoteRejectionReason'),
  json_extract(o.payload_json, '$.invoice.quoteRespondedAt'),
  'system',
  COALESCE(json_extract(o.payload_json, '$.invoice.quoteSentAt'), o.created_at),
  o.updated_at
FROM orders o
WHERE json_extract(o.payload_json, '$.invoice.tailoringFee') IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM order_quote_sections q
    WHERE q.order_id = o.id AND q.section = 'price'
  );

-- Backfill event log dari riwayat payload lama agar timeline tidak kosong.
INSERT INTO order_events (
  id, order_id, type, stage, actor, note, metadata_json, created_at
)
SELECT
  COALESCE(
    json_extract(evt.value, '$.id'),
    'legacy-event-' || o.id || '-' || evt.key
  ),
  o.id,
  COALESCE(json_extract(evt.value, '$.category'), 'pesanan'),
  NULL,
  COALESCE(json_extract(evt.value, '$.actor'), 'system'),
  COALESCE(json_extract(evt.value, '$.description'), ''),
  evt.value,
  COALESCE(json_extract(evt.value, '$.timestamp'), o.updated_at)
FROM orders o, json_each(o.payload_json, '$.history') evt
WHERE NOT EXISTS (
  SELECT 1 FROM order_events e
  WHERE e.id = COALESCE(
    json_extract(evt.value, '$.id'),
    'legacy-event-' || o.id || '-' || evt.key
  )
);
