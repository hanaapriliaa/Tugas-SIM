import { getDpDeadlineState } from "./order-tracking.ts";
import type { SubmittedOrder } from "./types/tailor.ts";

export type AdminOrderFilter =
  | "all"
  | "needs_quote"
  | "needs_verify"
  | "production"
  | "attention"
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
  { id: "closed", label: "Riwayat" },
];

/**
 * Menentukan satu kategori tab aktif yang saling eksklusif untuk setiap pesanan.
 * - closed (Riwayat): selesai atau dibatalkan.
 * - attention (Tinjauan): selesai produksi menunggu pelunasan, verifikasi pelunasan,
 *   pelunasan ditolak (status kembali ke selesai_jahit_menunggu_pelunasan), atau perlu tinjauan admin / lewat tenggat DP.
 * - production (Produksi): sedang dalam produksi, siap diambil/dikirim, atau dalam pengiriman.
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

  const deadline = getDpDeadlineState(order);
  if (
    order.status === "selesai_jahit_menunggu_pelunasan" ||
    order.status === "menunggu_verifikasi_pelunasan" ||
    order.status === "perlu_tinjauan_admin" ||
    deadline.requiresAdminReview
  ) {
    return "attention";
  }

  if (
    order.status === "dalam_produksi" ||
    order.status === "siap_diambil_atau_dikirim" ||
    order.status === "dalam_pengiriman"
  ) {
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
