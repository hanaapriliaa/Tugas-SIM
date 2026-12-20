"use client";

import { useMemo, useState } from "react";
import { ORDER_STATUS_META } from "@/lib/order-tracking";
import type { OrderStatus, SubmittedOrder } from "@/lib/types/tailor";

export type ChartPeriodFilter = "today" | "7d" | "30d" | "all";
export type TrendGranularity = "day" | "week" | "month";

const STATUS_COLORS: Record<OrderStatus, string> = {
  menunggu_penawaran: "#6f4e37",
  penawaran_dikirim: "#4b6482",
  penawaran_ditolak: "#b91c1c",
  menunggu_dp: "#b45309",
  menunggu_verifikasi_dp: "#0369a1",
  perlu_tinjauan_admin: "#c2410c",
  dalam_produksi: "#2563eb",
  selesai_jahit_menunggu_pelunasan: "#d97706",
  menunggu_verifikasi_pelunasan: "#0284c7",
  siap_diambil_atau_dikirim: "#15803d",
  dalam_pengiriman: "#0d9488",
  selesai: "#166534",
  dibatalkan: "#991b1b",
};

interface AdminOrderChartsProps {
  orders: SubmittedOrder[];
  activeStatusFilter: OrderStatus | "all";
  onSelectStatusFilter: (status: OrderStatus | "all") => void;
}

function isWithinPeriod(dateIso: string, period: ChartPeriodFilter): boolean {
  if (period === "all") return true;
  const created = new Date(dateIso).getTime();
  if (Number.isNaN(created)) return false;
  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;
  if (period === "today") {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    return created >= startOfToday.getTime();
  }
  if (period === "7d") return now - created <= 7 * dayMs;
  if (period === "30d") return now - created <= 30 * dayMs;
  return true;
}

function getTrendBucketKey(dateIso: string, granularity: TrendGranularity): { key: string; label: string } {
  const date = new Date(dateIso);
  if (Number.isNaN(date.getTime())) {
    return { key: "unknown", label: "-" };
  }
  if (granularity === "day") {
    const key = date.toISOString().slice(0, 10);
    const label = date.toLocaleDateString("id-ID", { day: "2-digit", month: "short" });
    return { key, label };
  }
  if (granularity === "week") {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    d.setDate(diff);
    const key = d.toISOString().slice(0, 10);
    const label = `Mg ${d.toLocaleDateString("id-ID", { day: "2-digit", month: "short" })}`;
    return { key, label };
  }
  const key = date.toISOString().slice(0, 7);
  const label = date.toLocaleDateString("id-ID", { month: "short", year: "2-digit" });
  return { key, label };
}

export function AdminOrderCharts({
  orders,
  activeStatusFilter,
  onSelectStatusFilter,
}: AdminOrderChartsProps) {
  const [period, setPeriod] = useState<ChartPeriodFilter>("all");
  const [granularity, setGranularity] = useState<TrendGranularity>("day");

  const periodOrders = useMemo(
    () => orders.filter((order) => isWithinPeriod(order.createdAt, period)),
    [orders, period],
  );

  const statusCounts = useMemo(() => {
    const map = new Map<OrderStatus, number>();
    for (const order of periodOrders) {
      map.set(order.status, (map.get(order.status) ?? 0) + 1);
    }
    return (Object.keys(ORDER_STATUS_META) as OrderStatus[])
      .map((status) => ({
        status,
        label: ORDER_STATUS_META[status].label,
        count: map.get(status) ?? 0,
        color: STATUS_COLORS[status],
      }))
      .filter((item) => item.count > 0)
      .sort((a, b) => b.count - a.count);
  }, [periodOrders]);

  const maxStatusCount = useMemo(
    () => Math.max(1, ...statusCounts.map((item) => item.count)),
    [statusCounts],
  );

  const donutSegments = useMemo(() => {
    const total = periodOrders.length;
    if (total === 0) return [];
    const radius = 52;
    const circumference = 2 * Math.PI * radius;
    let offset = 0;
    return statusCounts.map((item) => {
      const fraction = item.count / total;
      const length = fraction * circumference;
      const segment = {
        ...item,
        percentage: Math.round(fraction * 100),
        dasharray: `${length} ${circumference - length}`,
        dashoffset: -offset,
      };
      offset += length;
      return segment;
    });
  }, [periodOrders.length, statusCounts]);

  const trendBuckets = useMemo(() => {
    const map = new Map<string, { key: string; label: string; count: number }>();
    for (const order of periodOrders) {
      const { key, label } = getTrendBucketKey(order.createdAt, granularity);
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(key, { key, label, count: 1 });
      }
    }
    return Array.from(map.values())
      .sort((a, b) => a.key.localeCompare(b.key))
      .slice(-8);
  }, [granularity, periodOrders]);

  const maxTrendCount = useMemo(
    () => Math.max(1, ...trendBuckets.map((item) => item.count)),
    [trendBuckets],
  );

  return (
    <section className="rounded-[1.75rem] border border-cocoa/16 bg-cream/45 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cocoa/12 pb-4">
        <div>
          <p className="text-[0.625rem] font-semibold uppercase tracking-[0.18em] text-cocoa">
            Ringkasan Aktivitas Pesanan
          </p>
          <p className="mt-0.5 text-xs text-muted">
            Klik salah satu status pada diagram untuk memfilter daftar pesanan di bawah.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: "today", label: "Hari Ini" },
              { id: "7d", label: "7 Hari" },
              { id: "30d", label: "30 Hari" },
              { id: "all", label: "Semua" },
            ] as const
          ).map((item) => (
            <button
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                period === item.id
                  ? "bg-espresso text-ivory"
                  : "border border-cocoa/20 bg-ivory text-espresso hover:border-cocoa/40"
              }`}
              key={item.id}
              onClick={() => setPeriod(item.id)}
              type="button"
            >
              {item.label}
            </button>
          ))}

          {activeStatusFilter !== "all" ? (
            <button
              className="rounded-full border border-red-800/25 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-900 hover:bg-red-100"
              onClick={() => onSelectStatusFilter("all")}
              type="button"
            >
              Reset Filter: {ORDER_STATUS_META[activeStatusFilter].label}
            </button>
          ) : null}
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        {/* Donut Chart */}
        <div className="rounded-2xl border border-cocoa/12 bg-ivory p-4 lg:col-span-4">
          <p className="text-xs font-semibold text-espresso">Proporsi Status Pesanan</p>
          <p className="text-[0.6875rem] text-muted">Total {periodOrders.length} pesanan</p>

          {periodOrders.length === 0 ? (
            <div className="flex h-44 items-center justify-center text-xs text-muted">
              Belum ada pesanan pada periode ini.
            </div>
          ) : (
            <div className="mt-4 flex flex-col items-center gap-4 sm:flex-row lg:flex-col xl:flex-row">
              <div className="relative h-36 w-36 shrink-0">
                <svg className="h-full w-full -rotate-90" viewBox="0 0 140 140">
                  <circle
                    cx="70"
                    cy="70"
                    fill="transparent"
                    r="52"
                    stroke="#f3ece4"
                    strokeWidth="18"
                  />
                  {donutSegments.map((seg) => (
                    <circle
                      className="cursor-pointer transition-opacity hover:opacity-80"
                      cx="70"
                      cy="70"
                      fill="transparent"
                      key={seg.status}
                      onClick={() =>
                        onSelectStatusFilter(
                          activeStatusFilter === seg.status ? "all" : seg.status,
                        )
                      }
                      r="52"
                      stroke={seg.color}
                      strokeDasharray={seg.dasharray}
                      strokeDashoffset={seg.dashoffset}
                      strokeWidth={activeStatusFilter === seg.status ? "21" : "18"}
                    />
                  ))}
                </svg>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="font-[family-name:var(--font-display)] text-2xl text-espresso">
                    {periodOrders.length}
                  </span>
                  <span className="text-[0.625rem] uppercase tracking-[0.12em] text-muted">
                    Pesanan
                  </span>
                </div>
              </div>

              <div className="w-full space-y-1.5">
                {donutSegments.slice(0, 6).map((seg) => {
                  const isActive = activeStatusFilter === seg.status;
                  return (
                    <button
                      className={`flex w-full items-center justify-between rounded-lg px-2 py-1 text-left text-xs transition-colors ${
                        isActive ? "bg-cocoa/12 font-semibold text-espresso" : "hover:bg-cream/70"
                      }`}
                      key={seg.status}
                      onClick={() =>
                        onSelectStatusFilter(isActive ? "all" : seg.status)
                      }
                      type="button"
                    >
                      <span className="flex items-center gap-2 truncate">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: seg.color }}
                        />
                        <span className="truncate">{seg.label}</span>
                      </span>
                      <span className="ml-2 shrink-0 font-medium text-espresso">
                        {seg.count} ({seg.percentage}%)
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Bar Chart */}
        <div className="rounded-2xl border border-cocoa/12 bg-ivory p-4 lg:col-span-4">
          <p className="text-xs font-semibold text-espresso">Perbandingan per Status</p>
          <p className="text-[0.6875rem] text-muted">Klik batang untuk filter daftar</p>

          {statusCounts.length === 0 ? (
            <div className="flex h-44 items-center justify-center text-xs text-muted">
              Belum ada data status.
            </div>
          ) : (
            <div className="mt-4 space-y-2.5">
              {statusCounts.slice(0, 6).map((item) => {
                const widthPercent = Math.max(8, Math.round((item.count / maxStatusCount) * 100));
                const isActive = activeStatusFilter === item.status;
                return (
                  <button
                    className={`block w-full rounded-lg p-1 text-left transition-colors ${
                      isActive ? "bg-cocoa/10 ring-1 ring-cocoa/35" : "hover:bg-cream/60"
                    }`}
                    key={item.status}
                    onClick={() => onSelectStatusFilter(isActive ? "all" : item.status)}
                    type="button"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="truncate font-medium text-espresso">{item.label}</span>
                      <span className="ml-2 shrink-0 font-semibold text-cocoa">{item.count}</span>
                    </div>
                    <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-cream">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${widthPercent}%`,
                          backgroundColor: item.color,
                        }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Trend Chart */}
        <div className="rounded-2xl border border-cocoa/12 bg-ivory p-4 lg:col-span-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-espresso">Tren Pesanan Masuk</p>
              <p className="text-[0.6875rem] text-muted">Jumlah pengajuan per periode</p>
            </div>
            <div className="flex rounded-full border border-cocoa/18 bg-cream/60 p-0.5 text-[0.6875rem]">
              {(
                [
                  { id: "day", label: "Hari" },
                  { id: "week", label: "Minggu" },
                  { id: "month", label: "Bulan" },
                ] as const
              ).map((g) => (
                <button
                  className={`rounded-full px-2 py-0.5 font-medium transition-colors ${
                    granularity === g.id ? "bg-espresso text-ivory" : "text-muted hover:text-espresso"
                  }`}
                  key={g.id}
                  onClick={() => setGranularity(g.id)}
                  type="button"
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>

          {trendBuckets.length === 0 ? (
            <div className="flex h-44 items-center justify-center text-xs text-muted">
              Belum ada tren pesanan.
            </div>
          ) : (
            <div className="mt-5 flex h-40 items-end justify-between gap-2 border-b border-cocoa/15 pb-2">
              {trendBuckets.map((bucket) => {
                const heightPercent = Math.max(14, Math.round((bucket.count / maxTrendCount) * 100));
                return (
                  <div
                    className="flex flex-1 flex-col items-center justify-end gap-1.5"
                    key={bucket.key}
                  >
                    <span className="text-[0.6875rem] font-semibold text-espresso">
                      {bucket.count}
                    </span>
                    <div className="flex h-24 w-full items-end justify-center">
                      <div
                        className="w-full max-w-[2rem] rounded-t-lg bg-cocoa/85 transition-all duration-300 hover:bg-espresso"
                        style={{ height: `${heightPercent}%` }}
                        title={`${bucket.label}: ${bucket.count} pesanan`}
                      />
                    </div>
                    <span className="truncate text-[0.625rem] text-muted">{bucket.label}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
