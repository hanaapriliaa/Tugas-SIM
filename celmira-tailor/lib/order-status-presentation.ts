import { getProductionStageLabel } from "@/lib/order-journey";
import {
  formatDateOnlyId,
  formatDateTimeId,
  getLatestPaymentByStage,
  isPaymentVerified,
} from "@/lib/order-tracking";
import type { OrderStatus, SubmittedOrder } from "@/lib/types/tailor";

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
    primaryAction: null,
  },
  penawaran_dikirim: {
    label: "Penawaran Siap",
    shortDescription: "Tinjau dan setujui penawaran",
    tone: "warning",
    icon: "receipt",
    primaryAction: { label: "Lihat Penawaran", targetId: "invoice-panel" },
  },
  penawaran_ditolak: {
    label: "Penawaran Ditolak",
    shortDescription: "Penawaran ditolak, hubungi admin",
    tone: "danger",
    icon: "alert",
    primaryAction: null,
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
    primaryAction: null,
  },
  perlu_tinjauan_admin: {
    label: "Perlu Tinjauan",
    shortDescription: "Menunggu tinjauan batas DP admin",
    tone: "warning",
    icon: "alert",
    primaryAction: { label: "Lihat Penawaran", targetId: "invoice-panel" },
  },
  dalam_produksi: {
    label: "Dalam Proses",
    shortDescription: "Busana sedang dikerjakan penjahit",
    tone: "info",
    icon: "sliders",
    primaryAction: null,
  },
  selesai_jahit_menunggu_pelunasan: {
    label: "Bayar Pelunasan",
    shortDescription: "Lunasi sisa tagihan dan ongkir",
    tone: "warning",
    icon: "receipt",
    primaryAction: { label: "Bayar Pelunasan", targetId: "invoice-panel" },
  },
  menunggu_verifikasi_pelunasan: {
    label: "Verifikasi Lunas",
    shortDescription: "Bukti pelunasan sedang diperiksa admin",
    tone: "info",
    icon: "clock",
    primaryAction: null,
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
    primaryAction: null,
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

/**
 * Panel informasi pengiriman/pengambilan hanya ditampilkan bila datanya relevan.
 * Dipakai bersama oleh komponen panel dan tombol aksi utama agar target scroll selalu ada.
 */
export function shouldShowShippingInfo(order: SubmittedOrder): boolean {
  return (
    Boolean(order.courierName) ||
    Boolean(order.trackingNumber) ||
    Boolean(order.pickupReadyNote) ||
    order.productionStage === "siap_dikirim_atau_diambil" ||
    order.productionStage === "dalam_pengiriman_atau_siap_diambil" ||
    order.productionStage === "pesanan_selesai" ||
    order.status === "siap_diambil_atau_dikirim" ||
    order.status === "dalam_pengiriman" ||
    order.status === "selesai"
  );
}

/**
 * Aksi utama halaman tracking yang sudah disesuaikan dengan status pembayaran sebenarnya.
 * - Tidak menampilkan ajakan "Bayar DP"/"Bayar Pelunasan" bila pembayaran sudah terverifikasi
 *   atau bukti terakhir masih menunggu verifikasi admin.
 * - Mengembalikan null bila panel target tidak akan dirender.
 */
export function getCustomerPrimaryAction(order: SubmittedOrder): PrimaryOrderAction | null {
  // Bukti sedang diperiksa admin: arahkan ke status verifikasi, bukan ajakan membayar lagi.
  if (order.status === "menunggu_verifikasi_dp") {
    return { label: "Lihat Status Verifikasi DP", targetId: "invoice-panel" };
  }
  if (order.status === "menunggu_verifikasi_pelunasan") {
    return { label: "Lihat Status Verifikasi Pelunasan", targetId: "invoice-panel" };
  }

  const presentation = getOrderStatusPresentation(order.status);
  const action = presentation.primaryAction;
  if (!action) return null;

  if (action.targetId === "shipping-panel") {
    return shouldShowShippingInfo(order) ? action : null;
  }

  // targetId === "invoice-panel"
  if (order.status === "penawaran_dikirim") {
    return order.invoice.quoteStatus === "menunggu_persetujuan" ? action : null;
  }

  if (order.status === "menunggu_dp") {
    if (
      order.invoice.quoteStatus !== "disetujui" ||
      order.invoice.dpAmount === null ||
      isPaymentVerified(order, "dp")
    ) {
      return null;
    }
    const latestDpStatus = getLatestPaymentByStage(order, "dp")?.verificationStatus;
    if (latestDpStatus === "menunggu_verifikasi_admin") {
      return { label: "Lihat Status Verifikasi DP", targetId: "invoice-panel" };
    }
    return action;
  }

  if (order.status === "perlu_tinjauan_admin") {
    if (isPaymentVerified(order, "dp")) return null;
    if (
      getLatestPaymentByStage(order, "dp")?.verificationStatus === "menunggu_verifikasi_admin"
    ) {
      return { label: "Lihat Status Verifikasi DP", targetId: "invoice-panel" };
    }
    return action;
  }

  if (order.status === "selesai_jahit_menunggu_pelunasan") {
    if (isPaymentVerified(order, "pelunasan")) return null;
    const latestSettlementStatus =
      getLatestPaymentByStage(order, "pelunasan")?.verificationStatus;
    if (latestSettlementStatus === "menunggu_verifikasi_admin") {
      return { label: "Lihat Status Verifikasi Pelunasan", targetId: "invoice-panel" };
    }
    return order.invoice.settlementInvoiceNumber ? action : null;
  }

  return action;
}

/**
 * Scroll ke panel tujuan dengan memperhitungkan sticky header dan focus untuk aksesibilitas.
 * Mengembalikan false bila elemen target tidak ditemukan (pemanggil dapat memakai fallback).
 */
export function scrollToOrderPanel(targetId: PrimaryOrderAction["targetId"]): boolean {
  if (typeof document === "undefined") return false;
  const target = document.getElementById(targetId);
  if (!target) return false;

  const header = document.querySelector<HTMLElement>("header.sticky");
  const headerOffset = header ? header.getBoundingClientRect().bottom + 16 : 16;
  const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - headerOffset);
  const prefersReducedMotion =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  window.scrollTo({ top, behavior: prefersReducedMotion ? "auto" : "smooth" });

  // Pindahkan fokus ke panel agar pembaca layar dan pengguna keyboard langsung berada di tujuan.
  target.focus({ preventScroll: true });

  // Perbarui hash tanpa melompatkan halaman, sehingga refresh tetap membuka bagian yang sama.
  try {
    const url = new URL(window.location.href);
    url.hash = targetId;
    window.history.replaceState(null, "", url.toString());
  } catch {
    // Abaikan bila history API dibatasi.
  }
  return true;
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

export type StepperDynamicInfo = {
  text: string;
  countdown?: { text: string; expired: boolean } | null;
  trackingNumber?: string | null;
  courier?: string | null;
};

/**
 * Info ringkas 1 baris di bawah stepper 6 langkah sesuai status aktif.
 * Tanggal/resi hanya ditampilkan bila datanya benar-benar ada.
 */
export function getStepperDynamicInfo(order: SubmittedOrder): StepperDynamicInfo {
  switch (order.status) {
    case "menunggu_penawaran":
    case "penawaran_dikirim":
    case "penawaran_ditolak":
      return { text: "Menunggu konfirmasi harga admin" };

    case "menunggu_dp":
    case "perlu_tinjauan_admin": {
      const countdown = formatDpCountdown(order.invoice.dpDueAt);
      const dueText = order.invoice.dpDueAt
        ? `Bayar DP sebelum ${formatDateTimeId(order.invoice.dpDueAt)}`
        : "Segera bayar DP 50%";
      return { text: dueText, countdown };
    }

    case "menunggu_verifikasi_dp":
    case "menunggu_verifikasi_pelunasan":
      return { text: "Menunggu verifikasi pembayaran admin" };

    case "selesai_jahit_menunggu_pelunasan":
      return { text: "Lunasi sisa tagihan sebelum pengiriman" };

    case "dalam_produksi": {
      const stageLabel = getProductionStageLabel(order.productionStage);
      const est = order.estimatedCompletionDate
        ? ` · Estimasi selesai ${formatDateOnlyId(order.estimatedCompletionDate)}`
        : "";
      return { text: `Sedang dijahit (${stageLabel})${est}` };
    }

    case "siap_diambil_atau_dikirim":
    case "dalam_pengiriman": {
      const shippedText =
        order.status === "dalam_pengiriman"
          ? "Pesanan sedang dalam pengiriman"
          : "Siap dikirim atau diambil";
      const courier = order.delivery.courierNote?.trim() || null;
      return { text: shippedText, courier, trackingNumber: null };
    }

    case "selesai": {
      const doneDate = order.updatedAt ? formatDateOnlyId(order.updatedAt) : null;
      return { text: doneDate ? `Selesai pada ${doneDate}` : "Pesanan selesai" };
    }

    case "dibatalkan":
      return { text: "Pesanan dibatalkan" };
  }
}
