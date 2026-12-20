"use client";

import { useEffect, useMemo, useState } from "react";
import { BarChart3, Lightbulb, Palette, Scissors, Sparkles } from "lucide-react";
import {
  ADDITIONAL_MATERIAL_DEFINITIONS,
  buildMaterialsAnalytics,
  type AdditionalMaterialKey,
  type MaterialPeriodFilter,
} from "@/lib/admin-materials-analytics";
import { StatusMessage } from "@/components/ui/StatusMessage";
import { colorPaletteOptions, fabricOptions } from "@/lib/booking-options";
import { fetchAdminOrdersApi } from "@/lib/orders-client";
import type { SubmittedOrder } from "@/lib/types/tailor";

export function AdminMaterialsWorkspace() {
  const [orders, setOrders] = useState<SubmittedOrder[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [period, setPeriod] = useState<MaterialPeriodFilter>("bulanan");
  const [selectedFabric, setSelectedFabric] = useState<string>("semua");
  const [selectedColor, setSelectedColor] = useState<string>("semua");
  const [selectedTrim, setSelectedTrim] = useState<AdditionalMaterialKey>("lace");
  const [hoveredBar, setHoveredBar] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchAdminOrdersApi()
      .then((res) => {
        if (!active) return;
        setOrders(res.orders ?? []);
        setLoadError(null);
      })
      .catch(() => {
        if (!active) return;
        setOrders([]);
        setLoadError(
          "Belum terhubung ke sesi admin database. Masuk dengan akun admin untuk memuat data bahan aktual."
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const analytics = useMemo(
    () =>
      buildMaterialsAnalytics(orders, {
        period,
        fabric: selectedFabric,
        color: selectedColor,
        trim: "semua",
      }),
    [orders, period, selectedFabric, selectedColor]
  );

  const activeFabricDetail = useMemo(() => {
    if (selectedFabric === "semua") return null;
    return analytics.fabrics.find((f) => f.fabric === selectedFabric) ?? null;
  }, [analytics.fabrics, selectedFabric]);

  const activeTrimDetail = useMemo(
    () => analytics.additionalMaterials.find((t) => t.key === selectedTrim) ?? analytics.additionalMaterials[0],
    [analytics.additionalMaterials, selectedTrim]
  );

  const maxFabricDemand = Math.max(1, ...analytics.fabrics.map((f) => f.demandCount));
  const maxTrendDemand = Math.max(1, ...analytics.fabricTrend.map((t) => t.demandCount));
  const maxTrimDemand = Math.max(1, ...analytics.additionalMaterials.map((t) => t.demandCount));

  return (
    <div className="flex flex-col gap-6">
      {loadError ? (
        <StatusMessage title="Data bahan aktual belum dimuat" variant="warning">
          {loadError}
        </StatusMessage>
      ) : !isLoading && orders.length === 0 ? (
        <StatusMessage title="Belum ada data permintaan bahan aktual" variant="info">
          Data analisis bahan pada halaman ini diturunkan langsung dari pesanan pelanggan yang
          tersimpan di database D1. Setelah terdapat pesanan masuk, statistik kain, warna, dan
          bahan tambahan akan tampil secara otomatis.
        </StatusMessage>
      ) : null}

      {/* Filter Bar */}
      <section className="flex flex-wrap items-center gap-3 rounded-2xl border border-cocoa/15 bg-ivory p-4 shadow-2xs">
        <div className="flex items-center gap-1.5 rounded-xl border border-cocoa/20 bg-cream/40 p-1">
          {(["harian", "bulanan", "tahunan"] as MaterialPeriodFilter[]).map((p) => (
            <button
              className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                period === p
                  ? "bg-espresso text-ivory"
                  : "text-espresso hover:bg-cream"
              }`}
              key={p}
              onClick={() => setPeriod(p)}
              type="button"
            >
              {p}
            </button>
          ))}
        </div>

        <select
          aria-label="Filter jenis kain"
          className="rounded-xl border border-cocoa/25 bg-cream/30 px-3 py-2 text-xs text-espresso focus:border-espresso focus:outline-none"
          onChange={(e) => setSelectedFabric(e.target.value)}
          value={selectedFabric}
        >
          <option value="semua">Semua Kain</option>
          {fabricOptions.map((fabric) => (
            <option key={fabric} value={fabric}>
              {fabric}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter warna kain"
          className="rounded-xl border border-cocoa/25 bg-cream/30 px-3 py-2 text-xs text-espresso focus:border-espresso focus:outline-none"
          onChange={(e) => setSelectedColor(e.target.value)}
          value={selectedColor}
        >
          <option value="semua">Semua Warna</option>
          {colorPaletteOptions.map((col) => (
            <option key={col.name} value={col.name}>
              {col.name}
            </option>
          ))}
        </select>

        {isLoading ? (
          <span className="ml-auto text-xs text-muted">Memuat data pesanan...</span>
        ) : (
          <span className="ml-auto text-xs text-muted">
            {analytics.totalOrdersConsidered} permintaan valid · {analytics.totalProcessedOrders} diproses
          </span>
        )}
      </section>

      {/* BAGIAN A: BAHAN UTAMA — KAIN */}
      <section className="rounded-2xl border border-cocoa/15 bg-ivory p-5 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cocoa/12 pb-3">
          <div className="flex items-center gap-2">
            <Scissors className="h-4 w-4 text-cocoa" />
            <h2 className="font-[family-name:var(--font-display)] text-lg text-espresso">
              A. Bahan Utama — Kain
            </h2>
          </div>
          <span className="text-xs text-muted">
            Pilih chip kain untuk melihat analisis permintaan, warna, dan tren
          </span>
        </div>

        {/* Chip Interaktif Kain */}
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            className={`cursor-pointer rounded-full border px-3.5 py-2 text-xs font-medium transition-all ${
              selectedFabric === "semua"
                ? "border-espresso bg-espresso text-ivory shadow-xs"
                : "border-cocoa/20 bg-cream/40 text-espresso hover:border-cocoa/45 hover:bg-cream"
            }`}
            onClick={() => setSelectedFabric("semua")}
            type="button"
          >
            Semua Kain
          </button>
          {analytics.fabrics.map((item) => {
            const active = selectedFabric === item.fabric;
            return (
              <button
                className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-medium transition-all ${
                  active
                    ? "border-espresso bg-espresso text-ivory shadow-xs"
                    : "border-cocoa/20 bg-cream/40 text-espresso hover:border-cocoa/45 hover:bg-cream"
                }`}
                key={item.fabric}
                onClick={() => setSelectedFabric(active ? "semua" : item.fabric)}
                type="button"
              >
                <span>{item.fabric}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[0.625rem] ${
                    active ? "bg-ivory/20 text-ivory" : "bg-ivory text-cocoa"
                  }`}
                >
                  {item.demandCount}
                </span>
              </button>
            );
          })}
        </div>

        {/* Ringkasan Kain Terpilih / Semua Kain */}
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-cocoa/12 bg-cream/35 p-4">
            <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-cocoa">
              Total Permintaan
            </p>
            <p className="mt-1 text-2xl font-semibold text-espresso">
              {activeFabricDetail ? activeFabricDetail.demandCount : analytics.totalOrdersConsidered}
            </p>
            <p className="mt-0.5 text-xs text-muted">Pesanan memilih kain ini</p>
          </div>
          <div className="rounded-xl border border-cocoa/12 bg-cream/35 p-4">
            <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-cocoa">
              Penggunaan Aktual
            </p>
            <p className="mt-1 text-2xl font-semibold text-espresso">
              {activeFabricDetail ? activeFabricDetail.processedCount : analytics.totalProcessedOrders}{" "}
              <span className="text-sm font-normal text-muted">pesanan</span>
            </p>
            <p className="mt-0.5 text-[0.6875rem] text-muted">
              Catatan meter aktual belum tersedia di skema pesanan
            </p>
          </div>
          <div className="rounded-xl border border-cocoa/12 bg-cream/35 p-4">
            <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-cocoa">
              Warna Terfavorit
            </p>
            {(() => {
              const top = activeFabricDetail ? activeFabricDetail.topColor : analytics.allColors[0];
              return top ? (
                <div className="mt-1.5 flex items-center gap-2">
                  <span
                    className="h-4 w-4 rounded-full border border-cocoa/25"
                    style={{ backgroundColor: top.hex }}
                  />
                  <span className="text-base font-semibold text-espresso">{top.name}</span>
                  <span className="text-xs text-cocoa">({top.demandCount})</span>
                </div>
              ) : (
                <p className="mt-1.5 text-sm text-muted">Belum ada data</p>
              );
            })()}
          </div>
          <div className="rounded-xl border border-cocoa/12 bg-cream/35 p-4">
            <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-cocoa">
              Porsi Permintaan
            </p>
            <p className="mt-1 text-2xl font-semibold text-espresso">
              {analytics.totalOrdersConsidered === 0
                ? "0%"
                : activeFabricDetail
                  ? `${activeFabricDetail.percentage}%`
                  : "100%"}
            </p>
            <p className="mt-0.5 text-xs text-muted">Dari seluruh pesanan valid</p>
          </div>
        </div>

        {/* Diagram Perbandingan Kain & Tren Periode */}
        <div className="mt-6 grid gap-5 lg:grid-cols-2">
          <div className="rounded-xl border border-cocoa/12 bg-cream/25 p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-espresso">
                <BarChart3 className="h-3.5 w-3.5 text-cocoa" />
                Perbandingan Permintaan Jenis Kain
              </h3>
            </div>
            {analytics.totalOrdersConsidered === 0 ? (
              <p className="py-10 text-center text-xs text-muted">
                Belum ada data permintaan kain pada filter ini.
              </p>
            ) : (
              <div className="space-y-2.5">
                {analytics.fabrics.map((item) => {
                  const widthPct = Math.round((item.demandCount / maxFabricDemand) * 100);
                  return (
                    <div
                      className="group cursor-pointer"
                      key={item.fabric}
                      onClick={() =>
                        setSelectedFabric(selectedFabric === item.fabric ? "semua" : item.fabric)
                      }
                      onMouseEnter={() => setHoveredBar(item.fabric)}
                      onMouseLeave={() => setHoveredBar(null)}
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="truncate font-medium text-espresso">{item.fabric}</span>
                        <span className="text-cocoa">
                          {item.demandCount} ({item.percentage}%)
                        </span>
                      </div>
                      <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-cream">
                        <div
                          className={`h-full rounded-full transition-all duration-200 ${
                            selectedFabric === item.fabric || hoveredBar === item.fabric
                              ? "bg-espresso"
                              : "bg-cocoa/75"
                          }`}
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-cocoa/12 bg-cream/25 p-4">
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.12em] text-espresso">
              Tren Permintaan & Penggunaan ({period})
            </h3>
            {analytics.fabricTrend.length === 0 ? (
              <p className="py-10 text-center text-xs text-muted">
                Belum ada data pesanan pada filter ini.
              </p>
            ) : (
              <div className="flex h-44 items-end gap-2 pt-4">
                {analytics.fabricTrend.map((point) => {
                  const hPct = Math.max(8, Math.round((point.demandCount / maxTrendDemand) * 100));
                  return (
                    <div
                      className="group flex flex-1 flex-col items-center gap-1"
                      key={point.periodKey}
                      title={`${point.label}: ${point.demandCount} permintaan, ${point.processedCount} diproses`}
                    >
                      <span className="text-[0.625rem] font-semibold text-cocoa">
                        {point.demandCount}
                      </span>
                      <div className="flex h-28 w-full items-end justify-center">
                        <div
                          className="w-full max-w-[2.25rem] rounded-t-lg bg-cocoa/80 transition-colors group-hover:bg-espresso"
                          style={{ height: `${hPct}%` }}
                        />
                      </div>
                      <span className="truncate text-[0.625rem] text-muted">{point.label}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* SUB-BAGIAN B: ANALISIS WARNA KAIN */}
        <div className="mt-6 rounded-xl border border-cocoa/12 bg-cream/25 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-espresso">
              <Palette className="h-3.5 w-3.5 text-cocoa" />
              Analisis & Peringkat Warna Kain
            </h3>
            {selectedColor !== "semua" ? (
              <button
                className="cursor-pointer text-xs font-medium text-cocoa underline underline-offset-4 hover:text-espresso"
                onClick={() => setSelectedColor("semua")}
                type="button"
              >
                Reset Filter Warna
              </button>
            ) : null}
          </div>

          {analytics.allColors.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted">
              Belum ada data warna pada filter ini.
            </p>
          ) : (
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {analytics.allColors.map((col, idx) => {
                const active = selectedColor === col.name;
                return (
                  <button
                    className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left text-xs transition-all ${
                      active
                        ? "border-espresso bg-espresso text-ivory shadow-xs"
                        : "border-cocoa/15 bg-ivory text-espresso hover:border-cocoa/45"
                    }`}
                    key={col.name}
                    onClick={() => setSelectedColor(active ? "semua" : col.name)}
                    type="button"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="text-[0.6875rem] font-semibold opacity-70">
                        #{idx + 1}
                      </span>
                      <span
                        className="h-4 w-4 shrink-0 rounded-full border border-cocoa/25"
                        style={{ backgroundColor: col.hex }}
                      />
                      <span className="font-medium">{col.name}</span>
                    </div>
                    <span className={active ? "text-ivory/85" : "font-semibold text-cocoa"}>
                      {col.demandCount} ({col.percentage}%)
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* BAGIAN 2: BAHAN TAMBAHAN */}
      <section className="rounded-2xl border border-cocoa/15 bg-ivory p-5 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cocoa/12 pb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-cocoa" />
            <h2 className="font-[family-name:var(--font-display)] text-lg text-espresso">
              B. Bahan Tambahan
            </h2>
          </div>
          <span className="text-xs text-muted">
            Klik salah satu bahan tambahan untuk melihat detail analisisnya
          </span>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {ADDITIONAL_MATERIAL_DEFINITIONS.map((def) => {
            const stat = analytics.additionalMaterials.find((t) => t.key === def.key);
            const active = selectedTrim === def.key;
            return (
              <button
                className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium transition-all ${
                  active
                    ? "border-espresso bg-espresso text-ivory shadow-xs"
                    : "border-cocoa/20 bg-cream/40 text-espresso hover:border-cocoa/45 hover:bg-cream"
                }`}
                key={def.key}
                onClick={() => setSelectedTrim(def.key)}
                type="button"
              >
                <span>{def.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[0.625rem] ${
                    active ? "bg-ivory/20 text-ivory" : "bg-ivory text-cocoa"
                  }`}
                >
                  {stat?.demandCount ?? 0}
                </span>
              </button>
            );
          })}
        </div>

        {/* Panel Analisis Khusus Bahan Tambahan Terpilih */}
        {activeTrimDetail ? (
          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            <div className="rounded-xl border border-cocoa/12 bg-cream/30 p-4">
              <div className="flex items-center justify-between">
                <h3 className="font-[family-name:var(--font-display)] text-base text-espresso">
                  {activeTrimDetail.label}
                </h3>
                <span className="rounded-full bg-ivory px-2.5 py-0.5 text-[0.6875rem] font-semibold text-cocoa">
                  {activeTrimDetail.percentageOfOrders}% dari total pesanan
                </span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg bg-ivory p-3">
                  <p className="text-muted">Permintaan</p>
                  <p className="mt-0.5 text-lg font-semibold text-espresso">
                    {activeTrimDetail.demandCount} pesanan
                  </p>
                </div>
                <div className="rounded-lg bg-ivory p-3">
                  <p className="text-muted">Diproses</p>
                  <p className="mt-0.5 text-lg font-semibold text-espresso">
                    {activeTrimDetail.processedCount} pesanan
                  </p>
                </div>
              </div>
              <div className="mt-3 text-xs">
                <p className="font-semibold text-espresso">
                  Variasi Terfavorit:{" "}
                  <span className="font-normal text-cocoa">
                    {activeTrimDetail.topVariation
                      ? `${activeTrimDetail.topVariation.name} (${activeTrimDetail.topVariation.demandCount}×)`
                      : "Belum ada data"}
                  </span>
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-cocoa/12 bg-cream/30 p-4">
              <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.12em] text-espresso">
                Perbandingan Permintaan Bahan Tambahan
              </h3>
              {analytics.additionalMaterials.every((m) => m.demandCount === 0) ? (
                <p className="py-8 text-center text-xs text-muted">
                  Belum ada data permintaan bahan tambahan pada filter ini.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {analytics.additionalMaterials.map((item) => {
                    const wPct = Math.round((item.demandCount / maxTrimDemand) * 100);
                    return (
                      <div key={item.key}>
                        <div className="flex justify-between text-xs">
                          <span className="font-medium text-espresso">{item.label}</span>
                          <span className="text-cocoa">
                            {item.demandCount} ({item.percentageOfOrders}%)
                          </span>
                        </div>
                        <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-ivory">
                          <div
                            className={`h-full rounded-full ${
                              item.key === selectedTrim ? "bg-espresso" : "bg-cocoa/70"
                            }`}
                            style={{ width: `${wPct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ) : null}
      </section>

      {/* BAGIAN 4: RINGKASAN & REKOMENDASI BISNIS */}
      <section className="rounded-2xl border border-cocoa/15 bg-ivory p-5 shadow-2xs">
        <div className="flex items-center gap-2 border-b border-cocoa/12 pb-3">
          <Lightbulb className="h-4 w-4 text-cocoa" />
          <h2 className="font-[family-name:var(--font-display)] text-lg text-espresso">
            Insight & Rekomendasi Bisnis
          </h2>
        </div>

        {analytics.insights.length === 0 ? (
          <p className="py-6 text-center text-xs text-muted">
            Belum cukup data pesanan (minimal 3 pesanan valid) untuk menyusun rekomendasi bisnis.
          </p>
        ) : (
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            {analytics.insights.map((insight) => (
              <article
                className="rounded-xl border border-cocoa/12 bg-cream/30 p-4 text-xs"
                key={insight.id}
              >
                <h3 className="font-semibold text-espresso">{insight.title}</h3>
                <p className="mt-1.5 text-muted">{insight.reason}</p>
                <p className="mt-2 font-medium text-cocoa">{insight.recommendation}</p>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
