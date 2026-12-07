"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { DecisionSupportPanel } from "@/components/admin/analytics/DecisionSupportPanel";
import { OrderSankey } from "@/components/admin/analytics/OrderSankey";
import { PieCard, type PieDatasetOption } from "@/components/admin/analytics/PieCard";
import { AlertCircleIcon } from "@/components/ui/icons";
import type { AdminAnalyticsPayload, AnalyticsRange } from "@/lib/admin-analytics";
import { fetchAdminAnalyticsApi } from "@/lib/admin-client";
import { formatDateTimeId, formatRupiah } from "@/lib/order-tracking";

type AdminAnalyticsDashboardProps = {
  onOpenOrderDetail: (orderCode: string) => void;
  onNavigateTab: (tab: "orders" | "schedule" | "templates", orderCode?: string) => void;
};

const RANGE_OPTIONS: Array<{ id: AnalyticsRange; label: string }> = [
  { id: "30d", label: "30 Hari" },
  { id: "90d", label: "90 Hari" },
  { id: "all", label: "Semua" },
];

export function AdminAnalyticsDashboard({
  onOpenOrderDetail,
  onNavigateTab,
}: AdminAnalyticsDashboardProps) {
  const [range, setRange] = useState<AnalyticsRange>("90d");
  const [data, setData] = useState<AdminAnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAnalytics = useCallback(
    async (targetRange: AnalyticsRange, silent = false) => {
      if (silent) setRefreshing(true);
      else setLoading(true);
      setError(null);
      try {
        const res = await fetchAdminAnalyticsApi(targetRange);
        setData(res);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Gagal memuat data analitik dari server D1."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    []
  );

  useEffect(() => {
    void loadAnalytics(range, false);
  }, [range, loadAnalytics]);

  // Dengarkan event realtime order:updated yang diteruskan dari koneksi WebSocket AdminOrderManagement
  useEffect(() => {
    const handleOrderUpdated = () => {
      void loadAnalytics(range, true);
    };
    window.addEventListener("celmira:order-updated", handleOrderUpdated);
    return () => window.removeEventListener("celmira:order-updated", handleOrderUpdated);
  }, [range, loadAnalytics]);

  const pieDatasets = useMemo<PieDatasetOption[]>(() => {
    if (!data) return [];
    return [
      {
        id: "category",
        label: "Kategori Pakaian",
        description: "Sebaran pesanan masuk berdasarkan jenis busana custom.",
        slices: data.pie.byCategory,
      },
      {
        id: "stage",
        label: "Tahap Produksi",
        description: "Posisi pesanan saat ini pada 10 tahap produksi Celmira Tailor.",
        slices: data.pie.byProductionStage,
      },
      {
        id: "payment",
        label: "Pembayaran",
        description: "Komposisi status verifikasi DP 50% & pelunasan (pesanan aktif/selesai).",
        slices: data.pie.byPaymentComposition,
      },
      {
        id: "fulfillment",
        label: "Serah Terima",
        description: "Perbandingan metode ambil sendiri di butik vs pengiriman kurir.",
        slices: data.pie.byFulfillmentMethod,
      },
    ];
  }, [data]);

  return (
    <div className="shell py-10 sm:py-14">
      {/* Header & Kontrol Rentang Waktu */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.24em] text-cocoa">
            Analitik &amp; Dukungan Keputusan
          </p>
          <h1 className="mt-2 font-[family-name:var(--font-display)] text-3xl text-espresso sm:text-4xl">
            Analitik &amp; Keputusan
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            Ringkasan kinerja pesanan, distribusi kategori &amp; pembayaran, alur konversi Sankey,
            serta rekomendasi operasional berbasis aturan dari data Cloudflare D1 nyata.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            aria-label="Filter rentang waktu analitik"
            className="inline-flex rounded-full border border-cocoa/20 bg-ivory p-1"
            role="group"
          >
            {RANGE_OPTIONS.map((opt) => {
              const active = range === opt.id;
              return (
                <button
                  aria-pressed={active}
                  className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    active ? "bg-espresso text-ivory" : "text-muted hover:text-espresso"
                  }`}
                  key={opt.id}
                  onClick={() => setRange(opt.id)}
                  type="button"
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <button
            className="cursor-pointer rounded-full border border-cocoa/25 bg-ivory px-4 py-2 text-xs font-medium text-espresso transition-colors hover:border-espresso disabled:opacity-60"
            disabled={loading || refreshing}
            onClick={() => void loadAnalytics(range, Boolean(data))}
            type="button"
          >
            {refreshing ? "Memperbarui..." : "Muat Ulang"}
          </button>
        </div>
      </div>

      {data?.generatedAt ? (
        <p className="mt-3 text-[0.6875rem] text-muted">
          Terakhir dihitung dari D1: {formatDateTimeId(data.generatedAt)}
        </p>
      ) : null}

      {/* Error state */}
      {error ? (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-800/25 bg-red-50 px-4 py-3.5 text-xs text-red-950">
          <div className="flex items-center gap-2">
            <AlertCircleIcon className="h-4 w-4 shrink-0 text-red-800" />
            <span>{error}</span>
          </div>
          <button
            className="cursor-pointer rounded-full border border-red-800/30 bg-ivory px-3.5 py-1.5 font-medium text-red-950 hover:bg-red-100"
            onClick={() => void loadAnalytics(range, false)}
            type="button"
          >
            Coba Lagi
          </button>
        </div>
      ) : null}

      {/* Loading skeleton */}
      {loading && !data ? (
        <div className="mt-7 space-y-6">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div
                className="h-24 animate-pulse rounded-2xl border border-cocoa/12 bg-cream/60"
                key={idx}
              />
            ))}
          </div>
          <div className="h-72 animate-pulse rounded-[1.75rem] border border-cocoa/12 bg-cream/60" />
          <div className="h-80 animate-pulse rounded-[1.75rem] border border-cocoa/12 bg-cream/60" />
        </div>
      ) : data ? (
        <div className="mt-7 space-y-7">
          {/* Kartu Ringkasan KPI */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="rounded-2xl border border-cocoa/14 bg-cream/55 p-4">
              <p className="text-[0.625rem] font-semibold uppercase tracking-[0.16em] text-cocoa">
                Total Pesanan
              </p>
              <p className="mt-1 font-[family-name:var(--font-display)] text-2xl text-espresso">
                {data.summary.totalOrders}
              </p>
              <p className="mt-0.5 text-[0.6875rem] text-muted">
                Rata-rata:{" "}
                {data.summary.averageOrderValue > 0
                  ? formatRupiah(data.summary.averageOrderValue)
                  : "—"}
              </p>
            </div>

            <div className="rounded-2xl border border-cocoa/14 bg-cream/55 p-4">
              <p className="text-[0.625rem] font-semibold uppercase tracking-[0.16em] text-cocoa">
                Omzet Terverifikasi
              </p>
              <p className="mt-1 font-[family-name:var(--font-display)] text-2xl text-espresso">
                {formatRupiah(data.summary.verifiedRevenue)}
              </p>
              <p className="mt-0.5 text-[0.6875rem] text-muted">DP &amp; pelunasan valid</p>
            </div>

            <div className="rounded-2xl border border-cocoa/14 bg-cream/55 p-4">
              <p className="text-[0.625rem] font-semibold uppercase tracking-[0.16em] text-cocoa">
                Piutang Berjalan
              </p>
              <p className="mt-1 font-[family-name:var(--font-display)] text-2xl text-espresso">
                {formatRupiah(data.summary.outstandingReceivable)}
              </p>
              <p className="mt-0.5 text-[0.6875rem] text-muted">Tagihan disetujui belum lunas</p>
            </div>

            <div className="rounded-2xl border border-cocoa/14 bg-cream/55 p-4">
              <p className="text-[0.625rem] font-semibold uppercase tracking-[0.16em] text-cocoa">
                Konversi Penawaran
              </p>
              <p className="mt-1 font-[family-name:var(--font-display)] text-2xl text-espresso">
                {data.summary.quoteConversionRate !== null
                  ? `${data.summary.quoteConversionRate}%`
                  : "—"}
              </p>
              <p className="mt-0.5 text-[0.6875rem] text-muted">
                {data.summary.quotesApprovedCount} disetujui dari {data.summary.quotesRespondedCount}{" "}
                direspons
              </p>
            </div>

            <div className="rounded-2xl border border-cocoa/14 bg-cream/55 p-4">
              <p className="text-[0.625rem] font-semibold uppercase tracking-[0.16em] text-cocoa">
                Overdue DP &amp; Kapasitas
              </p>
              <p className="mt-1 font-[family-name:var(--font-display)] text-2xl text-espresso">
                {data.summary.dpOverdueCount}
                <span className="ml-1.5 text-sm font-normal text-muted">overdue</span>
              </p>
              <p className="mt-0.5 text-[0.6875rem] text-muted">
                Kapasitas: {data.summary.activeProductionCount}/{data.summary.weeklyQuota} (
                {data.summary.weeklyCapacityPercent}%)
              </p>
            </div>
          </div>

          {/* Panel Pengambilan Keputusan */}
          <DecisionSupportPanel
            decisions={data.decisions}
            onNavigateTab={onNavigateTab}
            totalOrders={data.summary.totalOrders}
          />

          {/* Pie Chart Distribusi */}
          <PieCard datasets={pieDatasets} initialDatasetId="category" />

          {/* Sankey Diagram Alur Pesanan */}
          <OrderSankey
            largestDropOff={data.sankey.largestDropOff}
            links={data.sankey.links}
            nodes={data.sankey.nodes}
            onOpenOrderDetail={onOpenOrderDetail}
            totalOrders={data.sankey.totalOrders}
          />
        </div>
      ) : null}
    </div>
  );
}
