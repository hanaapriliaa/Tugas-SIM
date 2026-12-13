-- Simpan profil pengiriman pelanggan pada akun agar dapat diisi otomatis
-- pada pesanan berikutnya. Data ini tetap bisa diubah pelanggan pada langkah
-- Identitas. Migrasi non-destruktif: hanya menambah satu kolom opsional.
ALTER TABLE customer_accounts ADD COLUMN delivery_json TEXT;
