export const CUSTOMER_ACCOUNT_SCHEMA_STATEMENTS: readonly string[] = [
  `CREATE TABLE IF NOT EXISTS customer_accounts (
    id TEXT PRIMARY KEY,
    phone_norm TEXT NOT NULL UNIQUE,
    full_name TEXT,
    whatsapp TEXT,
    email TEXT,
    delivery_json TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    last_login_at TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS idx_customer_accounts_phone
    ON customer_accounts(phone_norm)`,
  `CREATE TABLE IF NOT EXISTS customer_account_sessions (
    id TEXT PRIMARY KEY,
    account_id TEXT NOT NULL,
    token_hash TEXT NOT NULL UNIQUE,
    created_at TEXT NOT NULL,
    last_seen_at TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    revoked_at TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS idx_customer_account_sessions_account
    ON customer_account_sessions(account_id, created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_customer_account_sessions_expires
    ON customer_account_sessions(expires_at)`,
  `CREATE TABLE IF NOT EXISTS customer_otp_challenges (
    id TEXT PRIMARY KEY,
    phone_norm TEXT NOT NULL,
    channel TEXT NOT NULL CHECK (channel IN ('whatsapp','sms')),
    code_hash TEXT NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    max_attempts INTEGER NOT NULL DEFAULT 5,
    consumed_at TEXT,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_customer_otp_phone
    ON customer_otp_challenges(phone_norm, created_at DESC)`,
];

const initializedAccountDbs = new WeakSet<D1Database>();

export async function ensureCustomerAccountSchema(db: D1Database): Promise<void> {
  if (initializedAccountDbs.has(db)) return;
  await db.batch(CUSTOMER_ACCOUNT_SCHEMA_STATEMENTS.map((sql) => db.prepare(sql)));
  // Database lama (sebelum migrasi 0011) belum memiliki kolom profil pengiriman.
  // SQLite tidak mendukung "ADD COLUMN IF NOT EXISTS", jadi kegagalan karena
  // kolom sudah ada diabaikan.
  try {
    await db.prepare(`ALTER TABLE customer_accounts ADD COLUMN delivery_json TEXT`).run();
  } catch {
    // Kolom sudah ada.
  }
  initializedAccountDbs.add(db);
}
