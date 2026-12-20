-- Idempotensi pengajuan pesanan dicakupkan per akun pelanggan.
--
-- Indeks unik global lama (idx_orders_submission_key) diganti dengan indeks
-- gabungan (customer_account_id, submission_key) agar:
--   1. pengajuan ulang dari akun yang sama tetap menghasilkan satu pesanan;
--   2. dua akun berbeda tidak saling menimpa bila kebetulan memakai kunci klien
--      yang sama.
-- Migrasi non-destruktif: hanya mengganti indeks, tidak mengubah data pesanan.

DROP INDEX IF EXISTS idx_orders_submission_key;

CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_account_submission_key
  ON orders(customer_account_id, submission_key)
  WHERE submission_key IS NOT NULL;
