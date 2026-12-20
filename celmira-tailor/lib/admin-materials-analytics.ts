import {
  buttonOptions,
  colorPaletteOptions,
  embroideryOptions,
  fabricOptions,
  laceOptions,
  zipperOptions,
} from "@/lib/booking-options";
import type { SubmittedOrder } from "@/lib/types/tailor";

export type MaterialPeriodFilter = "harian" | "bulanan" | "tahunan";

export type AdditionalMaterialKey = "lace" | "embroidery" | "button" | "zipper";

export type AdditionalMaterialDefinition = {
  key: AdditionalMaterialKey;
  label: string;
  unit: string;
  options: readonly string[];
};

export const ADDITIONAL_MATERIAL_DEFINITIONS: readonly AdditionalMaterialDefinition[] = [
  { key: "lace", label: "Renda / Lace", unit: "meter", options: laceOptions },
  { key: "embroidery", label: "Bordir / Payet", unit: "paket", options: embroideryOptions },
  { key: "button", label: "Model Kancing", unit: "set", options: buttonOptions },
  { key: "zipper", label: "Model Resleting", unit: "pcs", options: zipperOptions },
] as const;

export type ColorDemandItem = {
  name: string;
  hex: string;
  demandCount: number;
  percentage: number;
  processedCount: number;
};

export type FabricAnalysisItem = {
  fabric: string;
  demandCount: number;
  processedCount: number;
  percentage: number;
  topColor: ColorDemandItem | null;
  colors: ColorDemandItem[];
};

export type PeriodTrendPoint = {
  periodKey: string;
  label: string;
  demandCount: number;
  processedCount: number;
};

export type AdditionalMaterialVariationItem = {
  name: string;
  demandCount: number;
  percentage: number;
};

export type AdditionalMaterialAnalysis = {
  key: AdditionalMaterialKey;
  label: string;
  unit: string;
  demandCount: number;
  processedCount: number;
  percentageOfOrders: number;
  topVariation: AdditionalMaterialVariationItem | null;
  variations: AdditionalMaterialVariationItem[];
  trend: PeriodTrendPoint[];
};

export type MaterialBusinessInsight = {
  id: string;
  title: string;
  reason: string;
  recommendation: string;
};

export type MaterialsAnalyticsResult = {
  totalOrdersConsidered: number;
  totalProcessedOrders: number;
  fabrics: FabricAnalysisItem[];
  allColors: ColorDemandItem[];
  fabricTrend: PeriodTrendPoint[];
  additionalMaterials: AdditionalMaterialAnalysis[];
  insights: MaterialBusinessInsight[];
};

const CANCELLED_STATUSES = new Set(["rejected", "cancelled", "dibatalkan"]);
const UNPROCESSED_STATUSES = new Set([
  "rejected",
  "cancelled",
  "dibatalkan",
  "submitted",
  "quoted",
  "awaiting_dp",
  "menunggu_penawaran",
  "penawaran_dikirim",
  "penawaran_ditolak",
  "menunggu_dp",
  "menunggu_verifikasi_dp",
  "perlu_tinjauan_admin",
]);

function isValidDemandOrder(order: SubmittedOrder): boolean {
  return !CANCELLED_STATUSES.has(order.status);
}

function isProcessedUsageOrder(order: SubmittedOrder): boolean {
  return !UNPROCESSED_STATUSES.has(order.status);
}

function formatPeriodBucket(isoDate: string, period: MaterialPeriodFilter): { key: string; label: string } {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return { key: "unknown", label: "Tidak diketahui" };
  }
  if (period === "harian") {
    const key = date.toISOString().slice(0, 10);
    const label = new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "short" }).format(date);
    return { key, label };
  }
  if (period === "tahunan") {
    const key = String(date.getFullYear());
    return { key, label: key };
  }
  const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
  const label = new Intl.DateTimeFormat("id-ID", { month: "short", year: "2-digit" }).format(date);
  return { key, label };
}

function extractAdditionalValue(order: SubmittedOrder, key: AdditionalMaterialKey): string {
  const s = order.specifications;
  if (key === "lace") return s.laceDetail?.trim() ?? "";
  if (key === "embroidery") return s.embroideryDetail?.trim() ?? "";
  if (key === "button") return s.buttonStyle?.trim() ?? "";
  return s.zipperStyle?.trim() ?? "";
}

function isMeaningfulTrimValue(value: string): boolean {
  return Boolean(value) && !value.toLowerCase().startsWith("tanpa ");
}

export function buildMaterialsAnalytics(
  rawOrders: SubmittedOrder[],
  filters: {
    period: MaterialPeriodFilter;
    fabric?: string;
    color?: string;
    trim?: AdditionalMaterialKey | "semua";
  }
): MaterialsAnalyticsResult {
  // Deduplicate by order.id
  const uniqueMap = new Map<string, SubmittedOrder>();
  for (const order of rawOrders) {
    if (order?.id && !uniqueMap.has(order.id) && isValidDemandOrder(order)) {
      uniqueMap.set(order.id, order);
    }
  }
  const validOrders = Array.from(uniqueMap.values());

  const colorHexLookup = new Map<string, string>(
    colorPaletteOptions.map((c) => [c.name.toLowerCase(), c.hex])
  );

  // Filter orders for trend/color/fabric views
  const filteredOrders = validOrders.filter((order) => {
    if (filters.fabric && filters.fabric !== "semua" && order.specifications.fabric !== filters.fabric) {
      return false;
    }
    if (filters.color && filters.color !== "semua" && order.specifications.colorName !== filters.color) {
      return false;
    }
    if (filters.trim && filters.trim !== "semua") {
      const val = extractAdditionalValue(order, filters.trim);
      if (!isMeaningfulTrimValue(val)) return false;
    }
    return true;
  });

  const totalOrdersConsidered = filteredOrders.length;
  const totalProcessedOrders = filteredOrders.filter(isProcessedUsageOrder).length;

  // 1. Fabric breakdown (always include all fabricOptions from customer website)
  const fabrics: FabricAnalysisItem[] = fabricOptions.map((fabricName) => {
    const matching = validOrders.filter((o) => {
      if (o.specifications.fabric !== fabricName) return false;
      if (filters.color && filters.color !== "semua" && o.specifications.colorName !== filters.color) {
        return false;
      }
      return true;
    });
    const demandCount = matching.length;
    const processedCount = matching.filter(isProcessedUsageOrder).length;
    const colorMap = new Map<string, { hex: string; demand: number; processed: number }>();

    for (const o of matching) {
      const cName = o.specifications.colorName?.trim() || "Tidak tercatat";
      const cHex = o.specifications.colorHex || colorHexLookup.get(cName.toLowerCase()) || "#d9bdb2";
      const prev = colorMap.get(cName) ?? { hex: cHex, demand: 0, processed: 0 };
      prev.demand += 1;
      if (isProcessedUsageOrder(o)) prev.processed += 1;
      colorMap.set(cName, prev);
    }

    const colors: ColorDemandItem[] = Array.from(colorMap.entries())
      .map(([name, info]) => ({
        name,
        hex: info.hex,
        demandCount: info.demand,
        processedCount: info.processed,
        percentage: demandCount > 0 ? Math.round((info.demand / demandCount) * 100) : 0,
      }))
      .sort((a, b) => b.demandCount - a.demandCount);

    return {
      fabric: fabricName,
      demandCount,
      processedCount,
      percentage: validOrders.length > 0 ? Math.round((demandCount / validOrders.length) * 100) : 0,
      topColor: colors[0] ?? null,
      colors,
    };
  });

  // 2. All colors ranking (filtered by selected fabric if any)
  const globalColorMap = new Map<string, { hex: string; demand: number; processed: number }>();
  for (const o of filteredOrders) {
    const cName = o.specifications.colorName?.trim() || "Tidak tercatat";
    const cHex = o.specifications.colorHex || colorHexLookup.get(cName.toLowerCase()) || "#d9bdb2";
    const prev = globalColorMap.get(cName) ?? { hex: cHex, demand: 0, processed: 0 };
    prev.demand += 1;
    if (isProcessedUsageOrder(o)) prev.processed += 1;
    globalColorMap.set(cName, prev);
  }
  const allColors: ColorDemandItem[] = Array.from(globalColorMap.entries())
    .map(([name, info]) => ({
      name,
      hex: info.hex,
      demandCount: info.demand,
      processedCount: info.processed,
      percentage: totalOrdersConsidered > 0 ? Math.round((info.demand / totalOrdersConsidered) * 100) : 0,
    }))
    .sort((a, b) => b.demandCount - a.demandCount);

  // 3. Period trend for main fabrics
  const trendMap = new Map<string, PeriodTrendPoint>();
  for (const o of filteredOrders) {
    const bucket = formatPeriodBucket(o.createdAt, filters.period);
    const prev = trendMap.get(bucket.key) ?? {
      periodKey: bucket.key,
      label: bucket.label,
      demandCount: 0,
      processedCount: 0,
    };
    prev.demandCount += 1;
    if (isProcessedUsageOrder(o)) prev.processedCount += 1;
    trendMap.set(bucket.key, prev);
  }
  const fabricTrend = Array.from(trendMap.values()).sort((a, b) =>
    a.periodKey.localeCompare(b.periodKey)
  );

  // 4. Additional materials
  const additionalMaterials: AdditionalMaterialAnalysis[] = ADDITIONAL_MATERIAL_DEFINITIONS.map(
    (def) => {
      const matching = validOrders.filter((o) => isMeaningfulTrimValue(extractAdditionalValue(o, def.key)));
      const demandCount = matching.length;
      const processedCount = matching.filter(isProcessedUsageOrder).length;
      const varMap = new Map<string, number>();
      const trimTrendMap = new Map<string, PeriodTrendPoint>();

      for (const o of matching) {
        const v = extractAdditionalValue(o, def.key);
        varMap.set(v, (varMap.get(v) ?? 0) + 1);
        const bucket = formatPeriodBucket(o.createdAt, filters.period);
        const prev = trimTrendMap.get(bucket.key) ?? {
          periodKey: bucket.key,
          label: bucket.label,
          demandCount: 0,
          processedCount: 0,
        };
        prev.demandCount += 1;
        if (isProcessedUsageOrder(o)) prev.processedCount += 1;
        trimTrendMap.set(bucket.key, prev);
      }

      const variations: AdditionalMaterialVariationItem[] = Array.from(varMap.entries())
        .map(([name, count]) => ({
          name,
          demandCount: count,
          percentage: demandCount > 0 ? Math.round((count / demandCount) * 100) : 0,
        }))
        .sort((a, b) => b.demandCount - a.demandCount);

      return {
        key: def.key,
        label: def.label,
        unit: def.unit,
        demandCount,
        processedCount,
        percentageOfOrders:
          validOrders.length > 0 ? Math.round((demandCount / validOrders.length) * 100) : 0,
        topVariation: variations[0] ?? null,
        variations,
        trend: Array.from(trimTrendMap.values()).sort((a, b) =>
          a.periodKey.localeCompare(b.periodKey)
        ),
      };
    }
  );

  // 5. Data-backed business insights (only when sample >= 3)
  const insights: MaterialBusinessInsight[] = [];
  if (validOrders.length >= 3) {
    const sortedFabrics = [...fabrics].sort((a, b) => b.demandCount - a.demandCount);
    const topFabric = sortedFabrics[0];
    if (topFabric && topFabric.demandCount > 0) {
      insights.push({
        id: "top-fabric",
        title: `Permintaan tertinggi pada ${topFabric.fabric}`,
        reason: `${topFabric.demandCount} dari ${validOrders.length} pesanan (${topFabric.percentage}%) memilih ${topFabric.fabric}.`,
        recommendation:
          "Prioritaskan pengembangan variasi desain baru menggunakan kain ini dan siapkan referensi katalog tambahannya.",
      });
    }

    const topColor = allColors[0];
    if (topColor && topColor.demandCount >= 2) {
      insights.push({
        id: "top-color",
        title: `Warna terfavorit: ${topColor.name}`,
        reason: `${topColor.name} dipilih pada ${topColor.demandCount} pesanan (${topColor.percentage}% dari filter aktif).`,
        recommendation:
          "Tonjolkan pilihan warna ini pada materi promosi atau rekomendasi desain awal pelanggan.",
      });
    }

    const topTrim = [...additionalMaterials].sort((a, b) => b.demandCount - a.demandCount)[0];
    if (topTrim && topTrim.demandCount >= 2) {
      insights.push({
        id: "top-trim",
        title: `Bahan tambahan paling diminati: ${topTrim.label}`,
        reason: `${topTrim.demandCount} pesanan (${topTrim.percentageOfOrders}%) meminta ${topTrim.label}${
          topTrim.topVariation ? ` dengan variasi terbanyak "${topTrim.topVariation.name}"` : ""
        }.`,
        recommendation:
          "Pertahankan ketersediaan variasi terfavorit tersebut dan evaluasi variasi lain yang jarang dipilih.",
      });
    }
  }

  return {
    totalOrdersConsidered,
    totalProcessedOrders,
    fabrics,
    allColors,
    fabricTrend,
    additionalMaterials,
    insights,
  };
}
