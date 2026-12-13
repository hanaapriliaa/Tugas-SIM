/**
 * Tipe minimal `import.meta.env` dari Vite.
 *
 * Nilai ini diganti secara statis saat build: `true` pada build produksi dan
 * `false` pada server pengembangan. Dipakai untuk mematikan mode tampilan OTP
 * lokal di produksi.
 */
interface ImportMetaEnv {
  readonly PROD: boolean;
  readonly DEV: boolean;
  readonly MODE: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
