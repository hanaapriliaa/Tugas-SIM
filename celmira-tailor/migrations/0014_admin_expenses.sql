CREATE TABLE IF NOT EXISTS admin_expenses (
  id TEXT PRIMARY KEY,
  expense_code TEXT NOT NULL UNIQUE,
  expense_date TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN (
    'Bahan Baku',
    'Biaya Produksi',
    'Ongkos Kirim',
    'Operasional',
    'Peralatan',
    'Pemasaran',
    'Lain-lain'
  )),
  amount INTEGER NOT NULL CHECK (amount > 0),
  payment_method TEXT NOT NULL CHECK (payment_method IN (
    'Transfer',
    'Tunai',
    'QRIS'
  )),
  note TEXT NOT NULL DEFAULT '',
  proof_r2_key TEXT UNIQUE,
  proof_file_name TEXT,
  proof_mime_type TEXT CHECK (
    proof_mime_type IS NULL OR proof_mime_type IN (
      'image/jpeg', 'image/png', 'image/webp', 'application/pdf'
    )
  ),
  proof_size_bytes INTEGER,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_admin_expenses_active_date
  ON admin_expenses(deleted_at, expense_date DESC, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_admin_expenses_category_date
  ON admin_expenses(category, expense_date DESC)
  WHERE deleted_at IS NULL;
