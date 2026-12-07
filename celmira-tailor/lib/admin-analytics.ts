import { buildOrderWhatsAppUpdateMessage, buildWhatsAppChatUrl, computeAdminRevenueSummary } from "./admin-exports.ts";
import { isActiveProductionOrder } from "./admin-modules.ts";
import {
  PRODUCTION_STAGES,
  formatRupiah,
  getDpDeadlineState,
  getLatestPaymentByStage,
  getProductionStageIndex,
  getProductionStageMeta,
  isPaymentVerified,
} from "./order-tracking.ts";
import type {
  AdminProductionCapacityConfig,
  ProductionStage,
  SubmittedOrder,
} from "@/lib/types/tailor";

export type AnalyticsRange = "30d" | "90d" | "all";

/**
 * Konfigurasi ambang batas terpusat untuk Panel Rekomendasi Keputusan.
 * Seluruh aturan keputusan merujuk ke konstanta ini agar mudah disesuaikan.
 */
export const ANALYTICS_DECISION_THRESHOLDS = {
  /** Bukti pembayaran menunggu verifikasi admin lebih dari X jam -> prioritas Tinggi */
  pendingPaymentVerifyHours: 6,
  /** Penawaran harga belum direspons pelanggan lebih dari X hari -> sarankan follow-up WA */
  unansweredQuoteDays: 2,
  /** Utilisasi kapasitas produksi mingguan >= X% -> sarankan tambah lead time / blokir tanggal */
  capacityHighPercent: 85,
  /** Utilisasi kapasitas produksi mingguan < X% -> sarankan promosi / buka slot */
  capacityLowPercent: 40,
  /** Conversion rate penawaran -> disetujui di bawah X% -> sarankan evaluasi harga */
  quoteConversionLowPercent: 50,
  /** Minimal jumlah penawaran ter-respons agar aturan konversi rendah dievaluasi */
  minQuotesForConversionRule: 3,
  /** Minimal pesanan menumpuk di satu tahap produksi agar ditandai bottleneck */
  bottleneckMinOrders: 2,
  /** Minimal total pesanan agar perbandingan kategori terlaris vs terendah ditampilkan */
  minOrdersForCategoryInsight: 2,
} as const;

export type PieSlice = {
  id: string;
  label: string;
  count: number;
  percentage: number;
  color: string;
  /** Nilai tambahan opsional (mis. nominal Rp untuk komposisi pembayaran) */
  amount?: number;
};

export type SankeyOrderRef = {
  id: string;
  orderCode: string;
  customerName: string;
  categoryName: string;
  statusLabel: string;
};

export type SankeyNodeId =
  | "pesanan_masuk"
  | "menunggu_penawaran"
  | "penawaran_dikirim"
  | "penawaran_disetujui"
  | "penawaran_ditolak"
  | "penawaran_belum_direspons"
  | "dp_24_jam"
  | "dp_terverifikasi"
  | "dp_menunggu"
  | "dp_timeout_tinjauan"
  | "dibatalkan"
  | "persiapan_bahan"
  | "pemotongan_kain"
  | "proses_penjahitan"
  | "finishing_qc"
  | "selesai_dikerjakan"
  | "menunggu_pelunasan"
  | "siap_dikirim_atau_diambil"
  | "pesanan_selesai";

export type SankeyNodeData = {
  id: SankeyNodeId;
  label: string;
  shortLabel: string;
  column: number;
  value: number;
  currentCount: number;
  percentageOfTotal: number;
  isDropOff: boolean;
  orders: SankeyOrderRef[];
};

export type SankeyLinkData = {
  id: string;
  source: SankeyNodeId;
  target: SankeyNodeId;
  value: number;
  percentageOfTotal: number;
  isDropOff: boolean;
};

export type SankeyDropOffHighlight = {
  linkId: string;
  sourceLabel: string;
  targetLabel: string;
  count: number;
  percentageOfTotal: number;
};

export type DecisionPriority = "tinggi" | "sedang" | "rendah";

export type DecisionRecommendation = {
  id: string;
  ruleKey:
    | "dp_overdue"
    | "payment_verify_delay"
    | "capacity_high"
    | "capacity_low"
    | "production_bottleneck"
    | "quote_unanswered"
    | "settlement_receivable"
    | "quote_conversion_low"
    | "category_demand";
  title: string;
  priority: DecisionPriority;
  metricLabel: string;
  reason: string;
  actionLabel: string;
  targetTab: "orders" | "schedule" | "templates";
  targetOrderCode?: string;
  whatsappUrl?: string;
  whatsappLabel?: string;
};

export type AdminAnalyticsSummary = {
  totalOrders: number;
  verifiedRevenue: number;
  outstandingReceivable: number;
  averageOrderValue: number;
  quoteConversionRate: number | null;
  quotesApprovedCount: number;
  quotesRespondedCount: number;
  dpOverdueCount: number;
  needsAdminReviewCount: number;
  activeProductionCount: number;
  weeklyCapacityPercent: number;
  weeklyQuota: number;
};

export type AdminAnalyticsPayload = {
  range: AnalyticsRange;
  generatedAt: string;
  thresholds: typeof ANALYTICS_DECISION_THRESHOLDS;
  summary: AdminAnalyticsSummary;
  pie: {
    byCategory: PieSlice[];
    byProductionStage: PieSlice[];
    byPaymentComposition: PieSlice[];
    byFulfillmentMethod: PieSlice[];
  };
  sankey: {
    totalOrders: number;
    nodes: SankeyNodeData[];
    links: SankeyLinkData[];
    largestDropOff: SankeyDropOffHighlight | null;
  };
  decisions: DecisionRecommendation[];
};

// Palet warna harmonis dengan tema Celmira Tailor (ivory, cream, cocoa, espresso, rose, sage hangat)
const BRAND_PIE_PALETTE = [
  "#3b2b25", // espresso
  "#704f46", // cocoa
  "#c19a90", // rose
  "#9b7365", // terracotta lembut
  "#5a443c", // walnut
  "#d4b2a5", // blush hangat
  "#856d63", // taupe
  "#4f5d52", // sage gelap
  "#b58a6a", // caramel
  "#7a6a58", // bronze
] as const;

const SANKEY_NODE_META: Record<
  SankeyNodeId,
  { label: string; shortLabel: string; column: number; isDropOff: boolean }
> = {
  pesanan_masuk: { label: "Pesanan Masuk", shortLabel: "Masuk", column: 0, isDropOff: false },
  menunggu_penawaran: {
    label: "Menunggu Penawaran",
    shortLabel: "Tunggu Tawar",
    column: 1,
    isDropOff: false,
  },
  penawaran_dikirim: {
    label: "Penawaran Dikirim",
    shortLabel: "Penawaran",
    column: 1,
    isDropOff: false,
  },
  penawaran_disetujui: {
    label: "Penawaran Disetujui",
    shortLabel: "Disetujui",
    column: 2,
    isDropOff: false,
  },
  penawaran_belum_direspons: {
    label: "Belum Direspons",
    shortLabel: "Belum Respons",
    column: 2,
    isDropOff: false,
  },
  penawaran_ditolak: {
    label: "Penawaran Ditolak",
    shortLabel: "Ditolak",
    column: 2,
    isDropOff: true,
  },
  dp_24_jam: { label: "DP 24 Jam", shortLabel: "DP 24 Jam", column: 3, isDropOff: false },
  dp_terverifikasi: {
    label: "DP Terverifikasi",
    shortLabel: "DP Valid",
    column: 4,
    isDropOff: false,
  },
  dp_menunggu: {
    label: "Menunggu / Verifikasi DP",
    shortLabel: "Proses DP",
    column: 4,
    isDropOff: false,
  },
  dp_timeout_tinjauan: {
    label: "Perlu Tinjauan / Timeout",
    shortLabel: "Timeout DP",
    column: 4,
    isDropOff: true,
  },
  dibatalkan: { label: "Dibatalkan", shortLabel: "Dibatalkan", column: 4, isDropOff: true },
  persiapan_bahan: {
    label: "Persiapan Bahan",
    shortLabel: "Bahan",
    column: 5,
    isDropOff: false,
  },
  pemotongan_kain: {
    label: "Pemotongan Kain",
    shortLabel: "Potong",
    column: 6,
    isDropOff: false,
  },
  proses_penjahitan: {
    label: "Proses Penjahitan",
    shortLabel: "Jahit",
    column: 7,
    isDropOff: false,
  },
  finishing_qc: {
    label: "Finishing & QC",
    shortLabel: "QC",
    column: 8,
    isDropOff: false,
  },
  selesai_dikerjakan: {
    label: "Selesai Dikerjakan",
    shortLabel: "Selesai Jahit",
    column: 9,
    isDropOff: false,
  },
  menunggu_pelunasan: {
    label: "Menunggu Pelunasan",
    shortLabel: "Pelunasan",
    column: 10,
    isDropOff: false,
  },
  siap_dikirim_atau_diambil: {
    label: "Siap Dikirim / Diambil",
    shortLabel: "Serah Terima",
    column: 11,
    isDropOff: false,
  },
  pesanan_selesai: {
    label: "Pesanan Selesai",
    shortLabel: "Selesai",
    column: 12,
    isDropOff: false,
  },
};

export function parseAnalyticsRange(raw: string | null | undefined): AnalyticsRange {
  if (raw === "30d" || raw === "90d" || raw === "all") return raw;
  return "90d";
}

export function filterOrdersByRange(
  orders: SubmittedOrder[],
  range: AnalyticsRange,
  now: Date = new Date()
): SubmittedOrder[] {
  if (range === "all") return orders;
  const days = range === "30d" ? 30 : 90;
  const cutoffMs = now.getTime() - days * 24 * 60 * 60 * 1000;
  return orders.filter((order) => {
    const createdMs = new Date(order.createdAt).getTime();
    return Number.isFinite(createdMs) && createdMs >= cutoffMs;
  });
}

function toPercentage(part: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((part / total) * 1000) / 10;
}

/**
 * Fungsi terpusat untuk memetakan status pesanan D1 (`status`, `invoice.quoteStatus`,
 * verifikasi pembayaran DP/pelunasan, dan `productionStage`) ke jalur node Sankey.
 *
 * Ubah fungsi ini saja apabila alur bisnis atau definisi tahap di masa depan berubah.
 * Setiap pesanan menghasilkan urutan node dari `pesanan_masuk` hingga node terakhirnya
 * sehingga jumlah aliran masuk & keluar pada setiap node selalu konsisten.
 */
export function mapOrderToSankeyPath(
  order: SubmittedOrder,
  now: Date = new Date()
): SankeyNodeId[] {
  const path: SankeyNodeId[] = ["pesanan_masuk"];

  const hasQuoteSent =
    Boolean(order.invoice.quoteSentAt) || order.invoice.quoteStatus !== "belum_dikirim";

  // 1. Belum pernah dikirim penawaran
  if (!hasQuoteSent) {
    path.push(order.status === "dibatalkan" ? "dibatalkan" : "menunggu_penawaran");
    return path;
  }

  path.push("penawaran_dikirim");

  // 2. Cabang respons penawaran
  if (order.invoice.quoteStatus === "ditolak" || order.status === "penawaran_ditolak") {
    path.push("penawaran_ditolak");
    return path;
  }

  if (order.invoice.quoteStatus !== "disetujui") {
    path.push(order.status === "dibatalkan" ? "dibatalkan" : "penawaran_belum_direspons");
    return path;
  }

  // 3. Penawaran disetujui -> masuk tahap DP 24 Jam
  path.push("penawaran_disetujui", "dp_24_jam");

  const dpVerified = isPaymentVerified(order, "dp");
  if (!dpVerified) {
    if (order.status === "dibatalkan") {
      path.push("dibatalkan");
      return path;
    }
    const deadline = getDpDeadlineState(order, now);
    if (order.status === "perlu_tinjauan_admin" || deadline.requiresAdminReview) {
      path.push("dp_timeout_tinjauan");
      return path;
    }
    path.push("dp_menunggu");
    return path;
  }

  // 4. DP 50% terverifikasi -> alur produksi berurutan (10 tahap)
  path.push("dp_terverifikasi");

  const stageOrder: readonly ProductionStage[] = [
    "persiapan_bahan",
    "pemotongan_kain",
    "proses_penjahitan",
    "finishing_qc",
    "selesai_dikerjakan",
    "menunggu_pelunasan",
    "siap_dikirim_atau_diambil",
    "dalam_pengiriman_atau_siap_diambil",
    "pesanan_selesai",
  ];

  const currentIdx = getProductionStageIndex(order.productionStage);
  // Tahap 1 ("menunggu_produksi") tetap berhenti di dp_terverifikasi (atau dibatalkan)
  if (currentIdx <= 0) {
    if (order.status === "dibatalkan") {
      path.push("dibatalkan");
    }
    return path;
  }

  const stageToNode: Record<Exclude<ProductionStage, "menunggu_produksi">, SankeyNodeId> = {
    persiapan_bahan: "persiapan_bahan",
    pemotongan_kain: "pemotongan_kain",
    proses_penjahitan: "proses_penjahitan",
    finishing_qc: "finishing_qc",
    selesai_dikerjakan: "selesai_dikerjakan",
    menunggu_pelunasan: "menunggu_pelunasan",
    siap_dikirim_atau_diambil: "siap_dikirim_atau_diambil",
    dalam_pengiriman_atau_siap_diambil: "siap_dikirim_atau_diambil",
    pesanan_selesai: "pesanan_selesai",
  };

  for (const st of stageOrder) {
    if (getProductionStageIndex(st) <= currentIdx) {
      const mapped = stageToNode[st as Exclude<ProductionStage, "menunggu_produksi">];
      if (path[path.length - 1] !== mapped) {
        path.push(mapped);
      }
    }
  }

  if (order.status === "dibatalkan" && path[path.length - 1] !== "dibatalkan") {
    path.push("dibatalkan");
  }

  return path;
}

function buildSankeyData(
  orders: SubmittedOrder[],
  now: Date
): AdminAnalyticsPayload["sankey"] {
  const totalOrders = orders.length;
  if (totalOrders === 0) {
    return { totalOrders: 0, nodes: [], links: [], largestDropOff: null };
  }

  const nodeCounts = new Map<SankeyNodeId, number>();
  const nodeCurrentOrders = new Map<SankeyNodeId, SankeyOrderRef[]>();
  const linkCounts = new Map<string, { source: SankeyNodeId; target: SankeyNodeId; value: number }>();

  for (const order of orders) {
    const path = mapOrderToSankeyPath(order, now);
    const ref: SankeyOrderRef = {
      id: order.id,
      orderCode: order.orderCode,
      customerName: order.customer.fullName,
      categoryName: order.categoryName,
      statusLabel: getProductionStageMeta(order.productionStage).shortLabel,
    };

    for (let i = 0; i < path.length; i += 1) {
      const nodeId = path[i];
      nodeCounts.set(nodeId, (nodeCounts.get(nodeId) ?? 0) + 1);
      if (i > 0) {
        const source = path[i - 1];
        const target = nodeId;
        const key = `${source}->${target}`;
        const existing = linkCounts.get(key);
        if (existing) {
          existing.value += 1;
        } else {
          linkCounts.set(key, { source, target, value: 1 });
        }
      }
    }

    const terminalNode = path[path.length - 1];
    const bucket = nodeCurrentOrders.get(terminalNode) ?? [];
    bucket.push(ref);
    nodeCurrentOrders.set(terminalNode, bucket);
  }

  // Hanya sertakan node dan link dengan nilai > 0
  const nodes: SankeyNodeData[] = Array.from(nodeCounts.entries())
    .filter(([, count]) => count > 0)
    .map(([id, value]) => {
      const meta = SANKEY_NODE_META[id];
      const currentList = nodeCurrentOrders.get(id) ?? [];
      return {
        id,
        label: meta.label,
        shortLabel: meta.shortLabel,
        column: meta.column,
        value,
        currentCount: currentList.length,
        percentageOfTotal: toPercentage(value, totalOrders),
        isDropOff: meta.isDropOff,
        orders: currentList.slice(0, 25),
      };
    })
    .sort((a, b) => a.column - b.column || b.value - a.value);

  const links: SankeyLinkData[] = Array.from(linkCounts.entries())
    .filter(([, item]) => item.value > 0)
    .map(([id, item]) => ({
      id,
      source: item.source,
      target: item.target,
      value: item.value,
      percentageOfTotal: toPercentage(item.value, totalOrders),
      isDropOff: SANKEY_NODE_META[item.target].isDropOff,
    }))
    .sort((a, b) => b.value - a.value);

  const dropOffLinks = links.filter((l) => l.isDropOff);
  const topDropOff = dropOffLinks[0] ?? null;
  const largestDropOff: SankeyDropOffHighlight | null = topDropOff
    ? {
        linkId: topDropOff.id,
        sourceLabel: SANKEY_NODE_META[topDropOff.source].label,
        targetLabel: SANKEY_NODE_META[topDropOff.target].label,
        count: topDropOff.value,
        percentageOfTotal: topDropOff.percentageOfTotal,
      }
    : null;

  return {
    totalOrders,
    nodes,
    links,
    largestDropOff,
  };
}

function buildPieDistributions(orders: SubmittedOrder[]): AdminAnalyticsPayload["pie"] {
  const total = orders.length;
  if (total === 0) {
    return {
      byCategory: [],
      byProductionStage: [],
      byPaymentComposition: [],
      byFulfillmentMethod: [],
    };
  }

  // a. Kategori pakaian
  const categoryMap = new Map<string, { label: string; count: number }>();
  for (const order of orders) {
    const key = order.categoryId || "lainnya";
    const cur = categoryMap.get(key);
    if (cur) cur.count += 1;
    else categoryMap.set(key, { label: order.categoryName || key, count: 1 });
  }
  const byCategory: PieSlice[] = Array.from(categoryMap.entries())
    .sort((a, b) => b[1].count - a[1].count)
    .map(([id, item], idx) => ({
      id,
      label: item.label,
      count: item.count,
      percentage: toPercentage(item.count, total),
      color: BRAND_PIE_PALETTE[idx % BRAND_PIE_PALETTE.length],
    }));

  // b. 10 Tahap produksi
  const stageCounts = new Map<ProductionStage, number>();
  for (const order of orders) {
    stageCounts.set(order.productionStage, (stageCounts.get(order.productionStage) ?? 0) + 1);
  }
  const byProductionStage: PieSlice[] = PRODUCTION_STAGES.map((stage, idx) => {
    const count = stageCounts.get(stage.id) ?? 0;
    return {
      id: stage.id,
      label: `${stage.step}. ${stage.shortLabel}`,
      count,
      percentage: toPercentage(count, total),
      color: BRAND_PIE_PALETTE[idx % BRAND_PIE_PALETTE.length],
    };
  }).filter((slice) => slice.count > 0);

  // c. Komposisi pembayaran (pesanan non-batal)
  let dpVerifiedOnly = 0;
  let settlementVerified = 0;
  let unpaidCount = 0;
  let dpVerifiedAmount = 0;
  let settlementVerifiedAmount = 0;
  let unpaidAmount = 0;

  const nonCancelled = orders.filter((o) => o.status !== "dibatalkan");
  for (const order of nonCancelled) {
    const dpOk = isPaymentVerified(order, "dp");
    const lnOk = isPaymentVerified(order, "pelunasan");
    const fee = order.invoice.tailoringFee ?? 0;
    const ship = order.invoice.shippingFee ?? 0;
    const dpVal = getLatestPaymentByStage(order, "dp")?.totalAmount ?? order.invoice.dpAmount ?? 0;
    const lnVal =
      getLatestPaymentByStage(order, "pelunasan")?.totalAmount ??
      order.invoice.settlementTotalAmount ??
      0;

    if (dpOk && lnOk) {
      settlementVerified += 1;
      settlementVerifiedAmount += dpVal + lnVal;
    } else if (dpOk) {
      dpVerifiedOnly += 1;
      dpVerifiedAmount += dpVal;
    } else {
      unpaidCount += 1;
      unpaidAmount += fee > 0 ? fee + ship : 0;
    }
  }
  const paymentDenom = nonCancelled.length;
  const byPaymentComposition: PieSlice[] = [
    {
      id: "pelunasan_terverifikasi",
      label: "Lunas (DP + Pelunasan Terverifikasi)",
      count: settlementVerified,
      percentage: toPercentage(settlementVerified, paymentDenom),
      color: "#4f5d52",
      amount: settlementVerifiedAmount,
    },
    {
      id: "dp_terverifikasi",
      label: "DP 50% Terverifikasi (Belum Lunas)",
      count: dpVerifiedOnly,
      percentage: toPercentage(dpVerifiedOnly, paymentDenom),
      color: "#704f46",
      amount: dpVerifiedAmount,
    },
    {
      id: "belum_dibayar",
      label: "Belum Dibayar / Menunggu Verifikasi",
      count: unpaidCount,
      percentage: toPercentage(unpaidCount, paymentDenom),
      color: "#c19a90",
      amount: unpaidAmount,
    },
  ].filter((s) => s.count > 0);

  // d. Metode fulfillment (ambil di butik vs kirim kurir)
  let pickupCount = 0;
  let shippingCount = 0;
  for (const order of orders) {
    if (order.delivery.method === "pickup") pickupCount += 1;
    else shippingCount += 1;
  }
  const byFulfillmentMethod: PieSlice[] = [
    {
      id: "shipping",
      label: "Kirim via Kurir",
      count: shippingCount,
      percentage: toPercentage(shippingCount, total),
      color: "#3b2b25",
    },
    {
      id: "pickup",
      label: "Ambil di Butik",
      count: pickupCount,
      percentage: toPercentage(pickupCount, total),
      color: "#c19a90",
    },
  ].filter((s) => s.count > 0);

  return {
    byCategory,
    byProductionStage,
    byPaymentComposition,
    byFulfillmentMethod,
  };
}

function buildDecisionRecommendations(params: {
  orders: SubmittedOrder[];
  allOrders: SubmittedOrder[];
  capacity: AdminProductionCapacityConfig;
  byCategory: PieSlice[];
  quoteConversionRate: number | null;
  quotesRespondedCount: number;
  now: Date;
}): DecisionRecommendation[] {
  const { orders, allOrders, capacity, byCategory, quoteConversionRate, quotesRespondedCount, now } =
    params;
  const recommendations: DecisionRecommendation[] = [];
  const T = ANALYTICS_DECISION_THRESHOLDS;

  // Aturan 1: DP overdue melewati 24 jam tanpa bukti
  const overdueOrders = orders.filter(
    (order) =>
      order.status !== "dibatalkan" &&
      order.status !== "selesai" &&
      (order.status === "perlu_tinjauan_admin" || getDpDeadlineState(order, now).requiresAdminReview)
  );
  if (overdueOrders.length > 0) {
    const first = overdueOrders[0];
    recommendations.push({
      id: "rec-dp-overdue",
      ruleKey: "dp_overdue",
      title: "Tinjau pesanan DP melewati batas 24 jam",
      priority: "tinggi",
      metricLabel: `${overdueOrders.length} pesanan overdue`,
      reason: `Terdapat ${overdueOrders.length} pesanan yang melewati batas pembayaran DP 24 jam tanpa bukti bayar (termasuk ${first.orderCode}). Perpanjang batas DP atau batalkan secara tercatat setelah konfirmasi.`,
      actionLabel: `Buka ${first.orderCode} di Pesanan`,
      targetTab: "orders",
      targetOrderCode: first.orderCode,
    });
  }

  // Aturan 2: Bukti pembayaran menunggu verifikasi lebih dari X jam
  const thresholdVerifyMs = T.pendingPaymentVerifyHours * 60 * 60 * 1000;
  const delayedVerifyOrders = orders.filter((order) => {
    if (order.status === "dibatalkan" || order.status === "selesai") return false;
    const pendingDp = getLatestPaymentByStage(order, "dp");
    const pendingLn = getLatestPaymentByStage(order, "pelunasan");
    const candidates = [pendingDp, pendingLn].filter(
      (p) => p && p.verificationStatus === "menunggu_verifikasi_admin" && p.proofUploadedAt
    );
    return candidates.some((p) => {
      const uploadedMs = new Date(p!.proofUploadedAt as string).getTime();
      return Number.isFinite(uploadedMs) && now.getTime() - uploadedMs >= thresholdVerifyMs;
    });
  });
  if (delayedVerifyOrders.length > 0) {
    const first = delayedVerifyOrders[0];
    recommendations.push({
      id: "rec-payment-verify-delay",
      ruleKey: "payment_verify_delay",
      title: "Verifikasi bukti pembayaran yang tertunda",
      priority: "tinggi",
      metricLabel: `${delayedVerifyOrders.length} bukti > ${T.pendingPaymentVerifyHours} jam`,
      reason: `${delayedVerifyOrders.length} pesanan memiliki bukti transfer yang menunggu verifikasi admin lebih dari ${T.pendingPaymentVerifyHours} jam. Segera verifikasi agar produksi/serah terima tidak tertunda.`,
      actionLabel: `Verifikasi ${first.orderCode}`,
      targetTab: "orders",
      targetOrderCode: first.orderCode,
    });
  }

  // Aturan 3: Kapasitas produksi mingguan (gunakan seluruh pesanan aktif D1 agar akurat secara operasional)
  const activeProductionOrders = allOrders.filter((o) => isActiveProductionOrder(o.status));
  const weeklyQuota = Math.max(1, capacity.weeklyOrderLimit);
  const utilizationPct = Math.round((activeProductionOrders.length / weeklyQuota) * 100);

  if (utilizationPct >= T.capacityHighPercent) {
    recommendations.push({
      id: "rec-capacity-high",
      ruleKey: "capacity_high",
      title: "Kapasitas produksi mendekati batas penuh",
      priority: "tinggi",
      metricLabel: `${activeProductionOrders.length}/${weeklyQuota} pesanan aktif (${utilizationPct}%)`,
      reason: `Beban kerja aktif telah mencapai ${utilizationPct}% dari kuota mingguan (${weeklyQuota} pesanan/minggu). Pertimbangkan menambah lead time standar (${capacity.standardLeadDays} hari) atau menutup tanggal penuh.`,
      actionLabel: "Atur Jadwal & Kapasitas",
      targetTab: "schedule",
    });
  } else if (allOrders.length > 0 && utilizationPct < T.capacityLowPercent) {
    recommendations.push({
      id: "rec-capacity-low",
      ruleKey: "capacity_low",
      title: "Slot produksi masih banyak tersedia",
      priority: "rendah",
      metricLabel: `${activeProductionOrders.length}/${weeklyQuota} pesanan aktif (${utilizationPct}%)`,
      reason: `Utilisasi saat ini ${utilizationPct}% (< ${T.capacityLowPercent}%). Anda dapat membuka slot lebih longgar atau menjalankan promosi kategori unggulan.`,
      actionLabel: "Lihat Jadwal & Kapasitas",
      targetTab: "schedule",
    });
  }

  // Aturan 4: Bottleneck produksi (tahap inti dengan tumpukan terbanyak)
  const coreStages: ProductionStage[] = [
    "persiapan_bahan",
    "pemotongan_kain",
    "proses_penjahitan",
    "finishing_qc",
  ];
  const stageBuckets = new Map<ProductionStage, SubmittedOrder[]>();
  for (const order of orders) {
    if (order.status === "dibatalkan" || order.status === "selesai") continue;
    if (coreStages.includes(order.productionStage)) {
      const list = stageBuckets.get(order.productionStage) ?? [];
      list.push(order);
      stageBuckets.set(order.productionStage, list);
    }
  }
  const topBottleneck = Array.from(stageBuckets.entries()).sort(
    (a, b) => b[1].length - a[1].length
  )[0];
  if (topBottleneck && topBottleneck[1].length >= T.bottleneckMinOrders) {
    const [stageId, list] = topBottleneck;
    const stageMeta = getProductionStageMeta(stageId);
    recommendations.push({
      id: "rec-production-bottleneck",
      ruleKey: "production_bottleneck",
      title: `Prioritaskan antrean tahap ${stageMeta.shortLabel}`,
      priority: list.length >= 4 ? "tinggi" : "sedang",
      metricLabel: `${list.length} pesanan menumpuk`,
      reason: `Tahap "${stageMeta.label}" saat ini menampung pesanan terbanyak (${list.length} pesanan). Alokasikan prioritas tim jahit agar target tanggal selesai tetap terjaga.`,
      actionLabel: `Tinjau ${list[0].orderCode}`,
      targetTab: "orders",
      targetOrderCode: list[0].orderCode,
    });
  }

  // Aturan 5: Penawaran belum direspons pelanggan lebih dari X hari
  const thresholdQuoteMs = T.unansweredQuoteDays * 24 * 60 * 60 * 1000;
  const staleQuotes = orders.filter((order) => {
    if (order.status !== "penawaran_dikirim" || !order.invoice.quoteSentAt) return false;
    const sentMs = new Date(order.invoice.quoteSentAt).getTime();
    return Number.isFinite(sentMs) && now.getTime() - sentMs >= thresholdQuoteMs;
  });
  if (staleQuotes.length > 0) {
    const first = staleQuotes[0];
    const waMsg = buildOrderWhatsAppUpdateMessage(first);
    const waUrl = buildWhatsAppChatUrl(first.customer.whatsapp, waMsg) ?? undefined;
    recommendations.push({
      id: "rec-quote-unanswered",
      ruleKey: "quote_unanswered",
      title: "Follow-up penawaran harga yang belum direspons",
      priority: "sedang",
      metricLabel: `${staleQuotes.length} penawaran > ${T.unansweredQuoteDays} hari`,
      reason: `${staleQuotes.length} penawaran harga belum mendapat persetujuan pelanggan selama lebih dari ${T.unansweredQuoteDays} hari (mis. ${first.orderCode}). Kirim pengingat sopan via WhatsApp.`,
      actionLabel: `Buka ${first.orderCode}`,
      targetTab: "orders",
      targetOrderCode: first.orderCode,
      whatsappUrl: waUrl,
      whatsappLabel: waUrl ? `Follow-up WA (${first.customer.fullName})` : undefined,
    });
  }

  // Aturan 6: Piutang pelunasan tertunda pada tahap menunggu_pelunasan
  const waitingSettlement = orders.filter(
    (order) =>
      order.status === "selesai_jahit_menunggu_pelunasan" ||
      (order.productionStage === "menunggu_pelunasan" &&
        !isPaymentVerified(order, "pelunasan") &&
        order.status !== "dibatalkan")
  );
  if (waitingSettlement.length > 0) {
    const totalPendingAmount = waitingSettlement.reduce(
      (sum, o) => sum + (o.invoice.settlementTotalAmount ?? o.invoice.settlementTailoringAmount ?? 0),
      0
    );
    const first = waitingSettlement[0];
    const waMsg = buildOrderWhatsAppUpdateMessage(first);
    const waUrl = buildWhatsAppChatUrl(first.customer.whatsapp, waMsg) ?? undefined;
    recommendations.push({
      id: "rec-settlement-receivable",
      ruleKey: "settlement_receivable",
      title: "Tagih pelunasan busana yang sudah selesai jahit",
      priority: "sedang",
      metricLabel: `${waitingSettlement.length} pesanan · ${formatRupiah(totalPendingAmount)}`,
      reason: `Terdapat ${waitingSettlement.length} busana selesai dijahit yang menunggu pelunasan senilai ${formatRupiah(totalPendingAmount)}. Ingatkan pelanggan agar pesanan segera dikirim/diambil.`,
      actionLabel: `Buka ${first.orderCode}`,
      targetTab: "orders",
      targetOrderCode: first.orderCode,
      whatsappUrl: waUrl,
      whatsappLabel: waUrl ? `Kirim Pengingat WA` : undefined,
    });
  }

  // Aturan 7: Konversi penawaran rendah
  if (
    quoteConversionRate !== null &&
    quotesRespondedCount >= T.minQuotesForConversionRule &&
    quoteConversionRate < T.quoteConversionLowPercent
  ) {
    recommendations.push({
      id: "rec-quote-conversion-low",
      ruleKey: "quote_conversion_low",
      title: "Evaluasi struktur penawaran harga",
      priority: "sedang",
      metricLabel: `Konversi ${quoteConversionRate}% (< ${T.quoteConversionLowPercent}%)`,
      reason: `Dari ${quotesRespondedCount} penawaran yang direspons pada rentang ini, hanya ${quoteConversionRate}% yang disetujui pelanggan. Tinjau kembali transparansi rincian bahan, estimasi waktu, atau opsi alternatif kain.`,
      actionLabel: "Tinjau Pesanan Penawaran",
      targetTab: "orders",
    });
  }

  // Aturan 8: Kategori terlaris vs paling sedikit
  if (orders.length >= T.minOrdersForCategoryInsight && byCategory.length >= 2) {
    const top = byCategory[0];
    const bottom = byCategory[byCategory.length - 1];
    if (top.count > bottom.count) {
      recommendations.push({
        id: "rec-category-demand",
        ruleKey: "category_demand",
        title: `Fokus stok bahan ${top.label} & evaluasi promosi ${bottom.label}`,
        priority: "rendah",
        metricLabel: `${top.label} (${top.count}) vs ${bottom.label} (${bottom.count})`,
        reason: `Kategori "${top.label}" menyumbang ${top.percentage}% pesanan pada rentang ini, sedangkan "${bottom.label}" baru ${bottom.count} pesanan (${bottom.percentage}%). Pastikan ketersediaan kain untuk ${top.label} dan pertimbangkan sorotan katalog untuk ${bottom.label}.`,
        actionLabel: "Kelola Template & Kategori",
        targetTab: "templates",
      });
    }
  }

  const priorityRank: Record<DecisionPriority, number> = {
    tinggi: 0,
    sedang: 1,
    rendah: 2,
  };
  return recommendations.sort((a, b) => priorityRank[a.priority] - priorityRank[b.priority]);
}

export function computeAdminAnalytics(
  allOrders: SubmittedOrder[],
  capacity: AdminProductionCapacityConfig,
  options: { range?: AnalyticsRange; now?: Date } = {}
): AdminAnalyticsPayload {
  const now = options.now ?? new Date();
  const range = options.range ?? "90d";
  const orders = filterOrdersByRange(allOrders, range, now);

  const revenue = computeAdminRevenueSummary(orders);
  const pricedOrders = orders.filter(
    (o) => o.status !== "dibatalkan" && (o.invoice.tailoringFee ?? 0) > 0
  );
  const averageOrderValue =
    pricedOrders.length > 0
      ? Math.round(
          pricedOrders.reduce((acc, o) => acc + (o.invoice.tailoringFee ?? 0), 0) /
            pricedOrders.length
        )
      : 0;

  const quotesApprovedCount = orders.filter((o) => o.invoice.quoteStatus === "disetujui").length;
  const quotesRejectedCount = orders.filter((o) => o.invoice.quoteStatus === "ditolak").length;
  const quotesRespondedCount = quotesApprovedCount + quotesRejectedCount;
  const quoteConversionRate =
    quotesRespondedCount > 0 ? toPercentage(quotesApprovedCount, quotesRespondedCount) : null;

  const dpOverdueCount = orders.filter(
    (o) =>
      o.status !== "dibatalkan" &&
      o.status !== "selesai" &&
      getDpDeadlineState(o, now).requiresAdminReview
  ).length;
  const needsAdminReviewCount = orders.filter((o) => o.status === "perlu_tinjauan_admin").length;

  const activeProductionCount = allOrders.filter((o) => isActiveProductionOrder(o.status)).length;
  const weeklyQuota = Math.max(1, capacity.weeklyOrderLimit);
  const weeklyCapacityPercent = Math.round((activeProductionCount / weeklyQuota) * 100);

  const pie = buildPieDistributions(orders);
  const sankey = buildSankeyData(orders, now);
  const decisions = buildDecisionRecommendations({
    orders,
    allOrders,
    capacity,
    byCategory: pie.byCategory,
    quoteConversionRate,
    quotesRespondedCount,
    now,
  });

  return {
    range,
    generatedAt: now.toISOString(),
    thresholds: ANALYTICS_DECISION_THRESHOLDS,
    summary: {
      totalOrders: orders.length,
      verifiedRevenue: revenue.totalCashReceived,
      outstandingReceivable: revenue.outstandingReceivable,
      averageOrderValue,
      quoteConversionRate,
      quotesApprovedCount,
      quotesRespondedCount,
      dpOverdueCount,
      needsAdminReviewCount,
      activeProductionCount,
      weeklyCapacityPercent,
      weeklyQuota,
    },
    pie,
    sankey,
    decisions,
  };
}
