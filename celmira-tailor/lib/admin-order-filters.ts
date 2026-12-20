import { getDpDeadlineState } from "./order-tracking.ts";
import type { SubmittedOrder } from "./types/tailor.ts";

export type AdminOrderFilter =
  | "all"
  | "needs_quote"
  | "needs_verify"
  | "production"
  | "attention"
  | "delivery"
  | "closed";

export const ADMIN_ORDER_FILTER_TABS: ReadonlyArray<{
  id: AdminOrderFilter;
  label: string;
}> = [
  { id: "all", label: "Semua" },
  { id: "needs_quote", label: "Penawaran" },
  { id: "needs_verify", label: "Verifikasi" },
  { id: "production", label: "Produksi" },
  { id: "attention", label: "Tinjauan" },
  { id: "delivery", label: "Pengiriman" },
  { id: "closed", label: "Riwayat" },
];

/**
 * Menentukan satu kategori tab aktif yang saling eksklusif untuk setiap pesanan.
 * - closed (Riwayat): tahap 10 (selesai) atau dibatalkan.
 * - delivery (Pengiriman): tahap 8 (siap diambil atau dikirim) dan tahap 9 (dalam pengiriman).
 * - attention (Tinjauan): tahap 7 (selesai jahit menunggu pelunasan, menunggu verifikasi pelunasan,
 *   pelunasan ditolak), perlu tinjauan admin, atau DP lewat tenggat review.
 * - production (Produksi): tahap 1–6 (dalam produksi).
 * - needs_verify (Verifikasi): menunggu pembayaran DP atau verifikasi DP oleh admin.
 * - needs_quote (Penawaran): penawaran dikirim (menunggu persetujuan pelanggan) atau ditolak (revisi).
 * - all (Semua): pesanan baru yang belum masuk ke tahap Penawaran (menunggu_penawaran).
 */
export function getAdminOrderFilterCategory(
  order: SubmittedOrder
): AdminOrderFilter {
  if (order.status === "selesai" || order.status === "dibatalkan") {
    return "closed";
  }

  if (
    order.status === "siap_diambil_atau_dikirim" ||
    order.status === "dalam_pengiriman"
  ) {
    return "delivery";
  }

  const deadline = getDpDeadlineState(order);
  if (
    order.status === "selesai_jahit_menunggu_pelunasan" ||
    order.status === "menunggu_verifikasi_pelunasan" ||
    order.status === "perlu_tinjauan_admin" ||
    deadline.requiresAdminReview
  ) {
    return "attention";
  }

  if (order.status === "dalam_produksi") {
    return "production";
  }

  if (
    order.status === "menunggu_verifikasi_dp" ||
    order.status === "menunggu_dp"
  ) {
    return "needs_verify";
  }

  if (
    order.status === "penawaran_dikirim" ||
    order.status === "penawaran_ditolak"
  ) {
    return "needs_quote";
  }

  return "all";
}

export function matchesAdminOrderFilter(
  order: SubmittedOrder,
  filter: AdminOrderFilter
): boolean {
  return getAdminOrderFilterCategory(order) === filter;
}
