export const ORDER_SCHEMA_STATEMENTS: readonly string[] = [
  `CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    order_code TEXT NOT NULL UNIQUE,
    tracking_access_code TEXT NOT NULL,
    customer_session_id TEXT,
    design_id TEXT,
    measurement_profile_id TEXT,
    status TEXT NOT NULL,
    production_stage TEXT NOT NULL,
    category_id TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    customer_whatsapp TEXT NOT NULL,
    target_date TEXT NOT NULL,
    payload_json TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_orders_code ON orders(order_code)`,
  `CREATE INDEX IF NOT EXISTS idx_orders_session ON orders(customer_session_id, updated_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status, updated_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_orders_updated ON orders(updated_at DESC)`,
  `CREATE TABLE IF NOT EXISTS order_files (
    id TEXT PRIMARY KEY,
    order_id TEXT,
    kind TEXT NOT NULL CHECK (kind IN ('order_reference', 'payment_proof', 'qris')),
    r2_key TEXT NOT NULL UNIQUE,
    file_name TEXT NOT NULL,
    mime_type TEXT NOT NULL CHECK (mime_type IN ('image/jpeg', 'image/png', 'image/webp', 'application/pdf')),
    size_bytes INTEGER NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
  )`,
  `CREATE INDEX IF NOT EXISTS idx_order_files_order ON order_files(order_id)`,
  `CREATE INDEX IF NOT EXISTS idx_order_files_kind ON order_files(kind)`,
  `CREATE TABLE IF NOT EXISTS admin_payment_config (
    id TEXT PRIMARY KEY CHECK (id = 'default'),
    qris_file_id TEXT,
    qris_file_name TEXT,
    qris_merchant_name TEXT,
    qris_updated_at TEXT,
    payment_instructions TEXT NOT NULL,
    dp_window_hours INTEGER NOT NULL DEFAULT 24,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS order_tracking_sessions (
    id TEXT PRIMARY KEY,
    token_hash TEXT NOT NULL,
    order_code TEXT NOT NULL,
    created_at TEXT NOT NULL,
    expires_at TEXT NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_tracking_session_pair
    ON order_tracking_sessions(token_hash, order_code)`,
  `CREATE INDEX IF NOT EXISTS idx_tracking_session_expires
    ON order_tracking_sessions(expires_at)`,
  `CREATE TABLE IF NOT EXISTS order_quote_sections (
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
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_quote_sections_version
    ON order_quote_sections(order_id, section, version)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_quote_sections_active
    ON order_quote_sections(order_id, section)
    WHERE status <> 'digantikan'`,
  `CREATE INDEX IF NOT EXISTS idx_quote_sections_order
    ON order_quote_sections(order_id, section, version DESC)`,
  `CREATE TABLE IF NOT EXISTS order_events (
    id TEXT PRIMARY KEY,
    order_id TEXT NOT NULL,
    type TEXT NOT NULL,
    stage INTEGER CHECK (stage IS NULL OR (stage >= 1 AND stage <= 6)),
    actor TEXT NOT NULL CHECK (actor IN ('customer', 'admin', 'system')),
    note TEXT NOT NULL,
    metadata_json TEXT,
    created_at TEXT NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
  )`,
  `CREATE INDEX IF NOT EXISTS idx_order_events_order
    ON order_events(order_id, created_at)`,
];

const ORDER_SCHEMA_ALTER_STATEMENTS: readonly string[] = [
  `ALTER TABLE orders ADD COLUMN design_id TEXT`,
  `ALTER TABLE orders ADD COLUMN measurement_profile_id TEXT`,
  `ALTER TABLE orders ADD COLUMN customer_account_id TEXT`,
  `ALTER TABLE orders ADD COLUMN submission_key TEXT`,
  `ALTER TABLE order_files ADD COLUMN fallback_blob BLOB`,
];

const ORDER_POST_ALTER_INDEXES: readonly string[] = [
  `CREATE INDEX IF NOT EXISTS idx_orders_design ON orders(design_id)`,
  `CREATE INDEX IF NOT EXISTS idx_orders_measurement_profile ON orders(measurement_profile_id)`,
  `CREATE INDEX IF NOT EXISTS idx_orders_account ON orders(customer_account_id, updated_at DESC)`,
  `DROP INDEX IF EXISTS idx_orders_submission_key`,
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_account_submission_key
     ON orders(customer_account_id, submission_key) WHERE submission_key IS NOT NULL`,
];

/**
 * Backfill runtime yang konsisten dengan migrasi 0012. Aman dijalankan
 * berulang karena seluruh INSERT memakai NOT EXISTS.
 */
const ORDER_JOURNEY_BACKFILL_STATEMENTS: readonly string[] = [
  `INSERT INTO order_quote_sections
     (id, order_id, section, version, status, content_json, customer_note,
      responded_at, created_by, created_at, updated_at)
   SELECT 'legacy-design-' || o.id, o.id, 'design', 1,
     CASE json_extract(o.payload_json, '$.invoice.quoteStatus')
       WHEN 'disetujui' THEN 'disetujui'
       WHEN 'ditolak' THEN 'perlu_revisi'
       ELSE 'menunggu_persetujuan'
     END,
     json_object('title', json_extract(o.payload_json, '$.designTitle'),
                 'summary', COALESCE(json_extract(o.payload_json, '$.designTitle'), '')),
     NULL, json_extract(o.payload_json, '$.invoice.quoteRespondedAt'), 'system',
     COALESCE(json_extract(o.payload_json, '$.invoice.quoteSentAt'), o.created_at),
     o.updated_at
   FROM orders o
   WHERE json_extract(o.payload_json, '$.invoice.tailoringFee') IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM order_quote_sections q
                     WHERE q.order_id = o.id AND q.section = 'design')`,
  `INSERT INTO order_quote_sections
     (id, order_id, section, version, status, content_json, customer_note,
      responded_at, created_by, created_at, updated_at)
   SELECT 'legacy-schedule-' || o.id, o.id, 'schedule', 1,
     CASE json_extract(o.payload_json, '$.invoice.quoteStatus')
       WHEN 'disetujui' THEN 'disetujui'
       WHEN 'ditolak' THEN 'perlu_revisi'
       ELSE 'menunggu_persetujuan'
     END,
     json_object('targetDate', json_extract(o.payload_json, '$.targetDate'),
                 'estimatedCompletionDate', COALESCE(
                   json_extract(o.payload_json, '$.estimatedCompletionDate'),
                   json_extract(o.payload_json, '$.targetDate'))),
     NULL, json_extract(o.payload_json, '$.invoice.quoteRespondedAt'), 'system',
     COALESCE(json_extract(o.payload_json, '$.invoice.quoteSentAt'), o.created_at),
     o.updated_at
   FROM orders o
   WHERE json_extract(o.payload_json, '$.invoice.tailoringFee') IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM order_quote_sections q
                     WHERE q.order_id = o.id AND q.section = 'schedule')`,
  `INSERT INTO order_quote_sections
     (id, order_id, section, version, status, content_json, customer_note,
      responded_at, created_by, created_at, updated_at)
   SELECT 'legacy-price-' || o.id, o.id, 'price', 1,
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
       'paymentMethod', 'qris'),
     json_extract(o.payload_json, '$.invoice.quoteRejectionReason'),
     json_extract(o.payload_json, '$.invoice.quoteRespondedAt'), 'system',
     COALESCE(json_extract(o.payload_json, '$.invoice.quoteSentAt'), o.created_at),
     o.updated_at
   FROM orders o
   WHERE json_extract(o.payload_json, '$.invoice.tailoringFee') IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM order_quote_sections q
                     WHERE q.order_id = o.id AND q.section = 'price')`,
  `INSERT INTO order_events
     (id, order_id, type, stage, actor, note, metadata_json, created_at)
   SELECT COALESCE(json_extract(evt.value, '$.id'),
                   'legacy-event-' || o.id || '-' || evt.key),
     o.id, COALESCE(json_extract(evt.value, '$.category'), 'pesanan'), NULL,
     COALESCE(json_extract(evt.value, '$.actor'), 'system'),
     COALESCE(json_extract(evt.value, '$.description'), ''), evt.value,
     COALESCE(json_extract(evt.value, '$.timestamp'), o.updated_at)
   FROM orders o, json_each(o.payload_json, '$.history') evt
   WHERE NOT EXISTS (
     SELECT 1 FROM order_events e
     WHERE e.id = COALESCE(json_extract(evt.value, '$.id'),
                           'legacy-event-' || o.id || '-' || evt.key)
   )`,
];

const initializedOrderDbs = new WeakSet<D1Database>();

export async function ensureOrderSchema(db: D1Database): Promise<void> {
  if (initializedOrderDbs.has(db)) return;
  await db.batch(ORDER_SCHEMA_STATEMENTS.map((sql) => db.prepare(sql)));
  for (const alterSql of ORDER_SCHEMA_ALTER_STATEMENTS) {
    try {
      await db.prepare(alterSql).run();
    } catch {
      // Kolom sudah ada pada database terbaru.
    }
  }
  await db.batch(ORDER_POST_ALTER_INDEXES.map((sql) => db.prepare(sql)));
  await db.batch(ORDER_JOURNEY_BACKFILL_STATEMENTS.map((sql) => db.prepare(sql)));
  initializedOrderDbs.add(db);
}
