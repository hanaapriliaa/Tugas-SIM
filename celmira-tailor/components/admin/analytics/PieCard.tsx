"use client";

import { useMemo, useState } from "react";
import type { PieSlice } from "@/lib/admin-analytics";
import { formatRupiah } from "@/lib/order-tracking";

export type PieDatasetOption = {
  id: string;
  label: string;
  description: string;
  slices: PieSlice[];
};

type PieCardProps = {
  datasets: PieDatasetOption[];
  initialDatasetId?: string;
};

type ComputedArc = {
  slice: PieSlice;
  path: string;
  labelX: number;
  labelY: number;
  isFullCircle: boolean;
};

function polarToCartesian(cx: number, cy: number, radius: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  };
}

function buildDonutArcPath(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  startAngle: number,
  endAngle: number
): string {
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;
  const outerStart = polarToCartesian(cx, cy, outerR, startAngle);
  const outerEnd = polarToCartesian(cx, cy, outerR, endAngle);
  const innerEnd = polarToCartesian(cx, cy, innerR, endAngle);
  const innerStart = polarToCartesian(cx, cy, innerR, startAngle);

  return [
    `M ${outerStart.x.toFixed(2)} ${outerStart.y.toFixed(2)}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 1 ${outerEnd.x.toFixed(2)} ${outerEnd.y.toFixed(2)}`,
    `L ${innerEnd.x.toFixed(2)} ${innerEnd.y.toFixed(2)}`,
    `A ${innerR} ${innerR} 0 ${largeArc} 0 ${innerStart.x.toFixed(2)} ${innerStart.y.toFixed(2)}`,
    "Z",
  ].join(" ");
}

export function PieCard({ datasets, initialDatasetId }: PieCardProps) {
  const [activeId, setActiveId] = useState<string>(initialDatasetId ?? datasets[0]?.id ?? "");
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const activeDataset = useMemo(
    () => datasets.find((d) => d.id === activeId) ?? datasets[0],
    [datasets, activeId]
  );

  const slices = activeDataset?.slices ?? [];
  const totalCount = useMemo(
    () => slices.reduce((sum, item) => sum + item.count, 0),
    [slices]
  );

  const arcs = useMemo<ComputedArc[]>(() => {
    if (totalCount <= 0) return [];
    const cx = 120;
    const cy = 120;
    const outerR = 98;
    const innerR = 54;
    const labelR = (outerR + innerR) / 2;

    let currentAngle = 0;
    return slices.map((slice) => {
      const sweep = (slice.count / totalCount) * 360;
      const isFullCircle = sweep >= 359.9;
      const startAngle = currentAngle;
      const endAngle = isFullCircle ? startAngle + 359.5 : startAngle + sweep;
      const midAngle = startAngle + sweep / 2;
      const labelPos = polarToCartesian(cx, cy, labelR, midAngle);
      currentAngle += sweep;

      return {
        slice,
        path: buildDonutArcPath(cx, cy, outerR, innerR, startAngle, endAngle),
        labelX: labelPos.x,
        labelY: labelPos.y,
        isFullCircle,
      };
    });
  }, [slices, totalCount]);

  const hoveredSlice = useMemo(
    () => slices.find((s) => s.id === hoveredId) ?? null,
    [slices, hoveredId]
  );

  return (
    <section className="rounded-[1.75rem] border border-cocoa/14 bg-cream/45 p-5 sm:p-6">
      <div className="flex flex-col gap-3 border-b border-cocoa/12 pb-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-[0.625rem] font-semibold uppercase tracking-[0.2em] text-cocoa">
            Distribusi Data
          </p>
          <h2 className="mt-1 font-[family-name:var(--font-display)] text-xl text-espresso">
            {activeDataset?.label ?? "Distribusi Pesanan"}
          </h2>
          {activeDataset?.description ? (
            <p className="mt-0.5 text-xs text-muted">{activeDataset.description}</p>
          ) : null}
        </div>

        {/* Switch antar 4 pie */}
        <div
          aria-label="Pilih dimensi pie chart"
          className="flex flex-wrap gap-1.5"
          role="tablist"
        >
          {datasets.map((dataset) => {
            const isSelected = dataset.id === activeDataset?.id;
            return (
              <button
                aria-selected={isSelected}
                className={`cursor-pointer rounded-full px-3 py-1.5 text-[0.6875rem] font-medium transition-colors ${
                  isSelected
                    ? "bg-espresso text-ivory"
                    : "border border-cocoa/18 bg-ivory text-muted hover:border-cocoa/40 hover:text-espresso"
                }`}
                key={dataset.id}
                onClick={() => {
                  setActiveId(dataset.id);
                  setHoveredId(null);
                }}
                role="tab"
                type="button"
              >
                {dataset.label}
              </button>
            );
          })}
        </div>
      </div>

      {totalCount === 0 ? (
        <div className="mt-6 flex min-h-[240px] flex-col items-center justify-center rounded-2xl border border-dashed border-cocoa/20 bg-ivory/75 p-6 text-center">
          <p className="text-sm font-medium text-espresso">Belum ada data pada rentang ini</p>
          <p className="mt-1 max-w-sm text-xs text-muted">
            Grafik distribusi akan terisi otomatis begitu terdapat pesanan masuk pada rentang waktu
            yang dipilih.
          </p>
        </div>
      ) : (
        <div className="mt-5 grid items-center gap-6 md:grid-cols-12">
          {/* SVG Donut Chart */}
          <div className="relative flex flex-col items-center md:col-span-5">
            <svg
              aria-label={`Diagram pie ${activeDataset?.label ?? "pesanan"} dengan total ${totalCount} pesanan`}
              className="h-56 w-56 max-w-full"
              role="img"
              viewBox="0 0 240 240"
            >
              {arcs.map((arc) => {
                const isHovered = hoveredId === arc.slice.id;
                return (
                  <g
                    className="cursor-pointer transition-opacity duration-200"
                    key={arc.slice.id}
                    onBlur={() => setHoveredId(null)}
                    onFocus={() => setHoveredId(arc.slice.id)}
                    onMouseEnter={() => setHoveredId(arc.slice.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    style={{ opacity: hoveredId && !isHovered ? 0.55 : 1 }}
                    tabIndex={0}
                  >
                    <path
                      d={arc.path}
                      fill={arc.slice.color}
                      stroke="#fbf7f2"
                      strokeWidth={arc.isFullCircle ? 0 : 2}
                    />
                    {arc.slice.percentage >= 8 ? (
                      <text
                        dominantBaseline="central"
                        fill="#fbf7f2"
                        fontSize="10"
                        fontWeight="600"
                        textAnchor="middle"
                        x={arc.labelX}
                        y={arc.labelY}
                      >
                        {Math.round(arc.slice.percentage)}%
                      </text>
                    ) : null}
                  </g>
                );
              })}

              {/* Ringkasan tengah donut */}
              <text
                dominantBaseline="central"
                fill="#3b2b25"
                fontSize="24"
                fontWeight="600"
                textAnchor="middle"
                x="120"
                y="112"
              >
                {hoveredSlice ? hoveredSlice.count : totalCount}
              </text>
              <text
                dominantBaseline="central"
                fill="#7d6a62"
                fontSize="10"
                textAnchor="middle"
                x="120"
                y="134"
              >
                {hoveredSlice ? `${hoveredSlice.percentage}%` : "Total Pesanan"}
              </text>
            </svg>

            {/* Tooltip aktif */}
            <div
              aria-live="polite"
              className="mt-2 min-h-[2.75rem] w-full rounded-xl border border-cocoa/12 bg-ivory px-3 py-2 text-center text-xs"
            >
              {hoveredSlice ? (
                <div>
                  <span className="font-semibold text-espresso">{hoveredSlice.label}</span>
                  <span className="text-muted">
                    {" "}
                    — {hoveredSlice.count} pesanan ({hoveredSlice.percentage}%)
                    {typeof hoveredSlice.amount === "number" && hoveredSlice.amount > 0
                      ? ` · ${formatRupiah(hoveredSlice.amount)}`
                      : ""}
                  </span>
                </div>
              ) : (
                <span className="text-muted">
                  Arahkan kursor ke segmen atau legend untuk melihat rincian jumlah &amp; persentase.
                </span>
              )}
            </div>
          </div>

          {/* Legend */}
          <div className="md:col-span-7">
            <ul className="space-y-2">
              {slices.map((slice) => {
                const isHovered = hoveredId === slice.id;
                return (
                  <li key={slice.id}>
                    <button
                      className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left text-xs transition-colors ${
                        isHovered
                          ? "border-espresso/40 bg-ivory shadow-xs"
                          : "border-cocoa/10 bg-ivory/75 hover:border-cocoa/30"
                      }`}
                      onBlur={() => setHoveredId(null)}
                      onFocus={() => setHoveredId(slice.id)}
                      onMouseEnter={() => setHoveredId(slice.id)}
                      onMouseLeave={() => setHoveredId(null)}
                      type="button"
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <span
                          aria-hidden="true"
                          className="h-3 w-3 shrink-0 rounded-full"
                          style={{ backgroundColor: slice.color }}
                        />
                        <span className="truncate font-medium text-espresso">{slice.label}</span>
                      </span>
                      <span className="shrink-0 text-right font-mono text-[0.75rem] text-muted">
                        <strong className="font-semibold text-espresso">{slice.count}</strong>{" "}
                        <span>({slice.percentage}%)</span>
                        {typeof slice.amount === "number" && slice.amount > 0 ? (
                          <span className="ml-2 hidden text-[0.6875rem] text-cocoa sm:inline">
                            {formatRupiah(slice.amount)}
                          </span>
                        ) : null}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Tabel tersembunyi untuk pembaca layar */}
          <table className="sr-only">
            <caption>{activeDataset?.label}</caption>
            <thead>
              <tr>
                <th>Kategori</th>
                <th>Jumlah</th>
                <th>Persentase</th>
              </tr>
            </thead>
            <tbody>
              {slices.map((slice) => (
                <tr key={slice.id}>
                  <td>{slice.label}</td>
                  <td>{slice.count}</td>
                  <td>{slice.percentage}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
