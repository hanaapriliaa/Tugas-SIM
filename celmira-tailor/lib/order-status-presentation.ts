import type { OrderStatus } from "@/lib/types/tailor";

export type StatusPresentationTone = "info" | "warning" | "success" | "danger";

export type StatusIconKey =
  | "clock"
  | "receipt"
  | "sliders"
  | "truck"
  | "check"
  | "alert";

export type PrimaryOrderAction = {
  label: string;
  targetId: "invoice-panel" | "shipping-panel";
};

export type OrderStatusPresentation = {
  label: string;
  shortDescription: string;
  tone: StatusPresentationTone;
  icon: StatusIconKey;
  primaryAction: PrimaryOrderAction | null;
};

/**
 * Pemetaan terpusat status pesanan -> label, kalimat pendek (maks 6 kata),
 * warna semantik, ikon, dan aksi utama pelanggan.
 */
const STATUS_PRESENTATION_MAP: Record<OrderStatus, OrderStatusPresentation> = {
  menunggu_penawaran: {
    label: "Menunggu Penawaran",
    shortDescription: "Menunggu konfirmasi harga admin",
    tone: "info",
    icon: "clock",
    primaryAction: { label: "Lihat Rincian", targetId: "invoice-panel" },
  },
  penawaran_dikirim: {
    label: "Penawaran Siap",
    shortDescription: "Tinjau dan setujui penawaran",
    tone: "warning",
    icon: "receipt",
    primaryAction: { label: "Lihat Penawaran", targetId: "invoice-panel" },
  },
  menunggu_dp: {
    label: "Bayar DP 50%",
    shortDescription: "Segera bayar DP dalam 24 jam",
    tone: "warning",
    icon: "receipt",
    primaryAction: { label: "Bayar DP", targetId: "invoice-panel" },
  },
  menunggu_verifikasi_dp: {
    label: "Verifikasi DP",
    shortDescription: "Bukti DP sedang diperiksa admin",
    tone: "info",
    icon: "clock",
    primaryAction: { label: "Lihat Bukti Bayar", targetId: "invoice-panel" },
  },
  perlu_tinjauan_admin: {
    label: "Perlu Tinjauan",
    shortDescription: "Menunggu tinjauan batas DP admin",
    tone: "warning",
    icon: "alert",
    primaryAction: { label: "Lihat Penawaran", targetId: "invoice-panel" },
  },
  penawaran_ditolak: {
    label: "Penawaran Ditolak",
    shortDescription: "Penawaran ditolak, hubungi admin",
    tone: "danger",
    icon: "alert",
    primaryAction: { label: "Lihat Penawaran", targetId: "invoice-panel" },
  },
  dalam_produksi: {
    label: "Dalam Proses",
    shortDescription: "Busana sedang dikerjakan penjahit",
    tone: "info",
    icon: "sliders",
    primaryAction: { label: "Lihat Rincian", targetId: "invoice-panel" },
  },
  selesai_jahit_menunggu_pelunasan: {
    label: "Bayar Pelunasan",
    shortDescription: "Lunasi sisa tagihan dan ongkir",
    tone: "warning",
    icon: "receipt",
    primaryAction: { label: "Unggah Bukti Bayar", targetId: "invoice-panel" },
  },
  menunggu_verifikasi_pelunasan: {
    label: "Verifikasi Lunas",
    shortDescription: "Bukti pelunasan sedang diperiksa admin",
    tone: "info",
    icon: "clock",
    primaryAction: { label: "Lihat Bukti Bayar", targetId: "invoice-panel" },
  },
  siap_diambil_atau_dikirim: {
    label: "Siap Kirim / Ambil",
    shortDescription: "Pesanan siap dikirim atau diambil",
    tone: "success",
    icon: "truck",
    primaryAction: { label: "Lacak Pengiriman", targetId: "shipping-panel" },
  },
  dalam_pengiriman: {
    label: "Dalam Pengiriman",
    shortDescription: "Pesanan sedang dalam perjalanan",
    tone: "info",
    icon: "truck",
    primaryAction: { label: "Lacak Pengiriman", targetId: "shipping-panel" },
  },
  selesai: {
    label: "Selesai",
    shortDescription: "Pesanan telah selesai diterima",
    tone: "success",
    icon: "check",
    primaryAction: { label: "Lacak Pengiriman", targetId: "shipping-panel" },
  },
  dibatalkan: {
    label: "Dibatalkan",
    shortDescription: "Pesanan dibatalkan",
    tone: "danger",
    icon: "alert",
    primaryAction: null,
  },
};

export function getOrderStatusPresentation(
  status: OrderStatus
): OrderStatusPresentation {
  return STATUS_PRESENTATION_MAP[status];
}

export function formatDpCountdown(
  dpDueAt: string | null | undefined,
  nowMs: number = Date.now()
): { text: string; expired: boolean } | null {
  if (!dpDueAt) return null;
  const dueMs = new Date(dpDueAt).getTime();
  if (Number.isNaN(dueMs)) return null;
  const diffMs = dueMs - nowMs;
  if (diffMs <= 0) {
    return { text: "Batas DP berakhir", expired: true };
  }
  const totalMinutes = Math.floor(diffMs / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return {
    text: `Sisa ${hours}j ${minutes}m`,
    expired: false,
  };
}
