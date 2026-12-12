-- Akun pelanggan Celmira: registrasi sekali via OTP, banyak pesanan per akun.
-- Migrasi non-destruktif; pesanan lama tetap utuh dan dapat ditautkan lewat nomor telepon.

CREATE TABLE IF NOT EXISTS customer_accounts (
  id TEXT PRIMARY KEY,
  phone_norm TEXT NOT NULL UNIQUE,
  full_name TEXT,
  whatsapp TEXT,
  email TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  last_login_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_customer_accounts_phone
  ON customer_accounts(phone_norm);

CREATE TABLE IF NOT EXISTS customer_account_sessions (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  revoked_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_customer_account_sessions_account
  ON customer_account_sessions(account_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_customer_account_sessions_expires
  ON customer_account_sessions(expires_at);

CREATE TABLE IF NOT EXISTS customer_otp_challenges (
  id TEXT PRIMARY KEY,
  phone_norm TEXT NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('whatsapp','sms')),
  code_hash TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  max_attempts INTEGER NOT NULL DEFAULT 5,
  consumed_at TEXT,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_customer_otp_phone
  ON customer_otp_challenges(phone_norm, created_at DESC);

ALTER TABLE orders ADD COLUMN customer_account_id TEXT;

CREATE INDEX IF NOT EXISTS idx_orders_account
  ON orders(customer_account_id, updated_at DESC);

-- Idempotensi: satu kunci pengajuan hanya boleh menghasilkan satu pesanan.
ALTER TABLE orders ADD COLUMN submission_key TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_submission_key
  ON orders(submission_key) WHERE submission_key IS NOT NULL;
