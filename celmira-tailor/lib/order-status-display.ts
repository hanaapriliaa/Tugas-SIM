import { getOrderJourney, getOrderJourneyForStatus } from "./order-journey.ts";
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
  productionStage: ProductionStage,
  order?: SubmittedOrder
): OrderStatusDisplay {
  const journey = order
    ? getOrderJourney(order)
    : getOrderJourneyForStatus(status, productionStage);
  return {
    badge: journey.badge,
    tone: journey.tone === "neutral" ? "info" : journey.tone,
    stageLabel: journey.stageLabel,
    helperText: journey.subStatus
      ? `${journey.subStatus}. ${journey.helperText}`
      : journey.helperText || HELPER_TEXT,
  };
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
