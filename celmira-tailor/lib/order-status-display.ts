import { getProductionStageMeta } from "./order-tracking.ts";
import type { OrderStatus, ProductionStage, SubmittedOrder } from "@/lib/types/tailor";

export type CustomerOrderBadge =
  | "Berlangsung"
  | "Perlu Tindakan"
  | "Selesai"
  | "Dibatalkan";

export type CustomerOrderBadgeTone = "info" | "warning" | "success" | "danger";

export type OrderStatusDisplay = {
  badge: CustomerOrderBadge;
  tone: CustomerOrderBadgeTone;
  stageLabel: string;
  helperText: string;
};

const HELPER_TEXT = "Status mengikuti perkembangan pesanan.";

/**
 * Pemetaan terpusat dari seluruh `OrderStatus` (13 nilai asli) & `ProductionStage` (10 tahap)
 * ke badge ringkas + nama tahap yang mudah dipahami pelanggan di panel Status Pesanan sidebar.
 */
export function mapOrderStatusToDisplay(
  status: OrderStatus,
  productionStage: ProductionStage
): OrderStatusDisplay {
  switch (status) {
    case "menunggu_penawaran":
      return {
        badge: "Berlangsung",
        tone: "info",
        stageLabel: "Konfirmasi Pesanan",
        helperText: HELPER_TEXT,
      };
    case "penawaran_dikirim":
      return {
        badge: "Perlu Tindakan",
        tone: "warning",
        stageLabel: "Persetujuan Penawaran",
        helperText: HELPER_TEXT,
      };
    case "penawaran_ditolak":
      return {
        badge: "Perlu Tindakan",
        tone: "warning",
        stageLabel: "Penawaran Ditolak",
        helperText: HELPER_TEXT,
      };
    case "menunggu_dp":
      return {
        badge: "Perlu Tindakan",
        tone: "warning",
        stageLabel: "Pembayaran DP 50%",
        helperText: HELPER_TEXT,
      };
    case "menunggu_verifikasi_dp":
      return {
        badge: "Berlangsung",
        tone: "info",
        stageLabel: "Verifikasi DP 50%",
        helperText: HELPER_TEXT,
      };
    case "perlu_tinjauan_admin":
      return {
        badge: "Perlu Tindakan",
        tone: "warning",
        stageLabel: "Tinjauan Batas DP",
        helperText: HELPER_TEXT,
      };
    case "dalam_produksi": {
      const stageMeta = getProductionStageMeta(productionStage);
      return {
        badge: "Berlangsung",
        tone: "info",
        stageLabel: stageMeta.label,
        helperText: HELPER_TEXT,
      };
    }
    case "selesai_jahit_menunggu_pelunasan":
      return {
        badge: "Perlu Tindakan",
        tone: "warning",
        stageLabel: "Menunggu Pelunasan",
        helperText: HELPER_TEXT,
      };
    case "menunggu_verifikasi_pelunasan":
      return {
        badge: "Berlangsung",
        tone: "info",
        stageLabel: "Verifikasi Pelunasan",
        helperText: HELPER_TEXT,
      };
    case "siap_diambil_atau_dikirim":
      return {
        badge: "Berlangsung",
        tone: "info",
        stageLabel: "Siap Dikirim atau Diambil",
        helperText: HELPER_TEXT,
      };
    case "dalam_pengiriman":
      return {
        badge: "Berlangsung",
        tone: "info",
        stageLabel: "Dalam Pengiriman",
        helperText: HELPER_TEXT,
      };
    case "selesai":
      return {
        badge: "Selesai",
        tone: "success",
        stageLabel: "Pesanan Selesai",
        helperText: HELPER_TEXT,
      };
    case "dibatalkan":
      return {
        badge: "Dibatalkan",
        tone: "danger",
        stageLabel: "Pesanan Dibatalkan",
        helperText: HELPER_TEXT,
      };
  }
}

export function selectPrimaryGuestOrder(orders: SubmittedOrder[]): {
  primaryOrder: SubmittedOrder | null;
  activeCount: number;
  totalCount: number;
} {
  if (orders.length === 0) {
    return { primaryOrder: null, activeCount: 0, totalCount: 0 };
  }

  const activeOrders = orders.filter(
    (order) => order.status !== "selesai" && order.status !== "dibatalkan"
  );

  // Prioritaskan pesanan aktif terbaru; jika semua selesai/batal, tampilkan yang terbaru
  const primaryOrder = activeOrders[0] ?? orders[0];
  return {
    primaryOrder,
    activeCount: activeOrders.length,
    totalCount: orders.length,
  };
}
