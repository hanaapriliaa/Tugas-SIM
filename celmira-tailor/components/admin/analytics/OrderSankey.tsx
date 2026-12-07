"use client";

import { useMemo, useState } from "react";
import { AlertCircleIcon, ArrowRight } from "@/components/ui/icons";
import type {
  SankeyDropOffHighlight,
  SankeyLinkData,
  SankeyNodeData,
  SankeyNodeId,
} from "@/lib/admin-analytics";

type OrderSankeyProps = {
  totalOrders: number;
  nodes: SankeyNodeData[];
  links: SankeyLinkData[];
  largestDropOff: SankeyDropOffHighlight | null;
  onOpenOrderDetail: (orderCode: string) => void;
};

type PositionedNode = SankeyNodeData & {
  x: number;
  y: number;
  width: number;
  height: number;
};

type PositionedLink = SankeyLinkData & {
  path: string;
  strokeWidth: number;
  sourceLabel: string;
  targetLabel: string;
};

export function OrderSankey({
  totalOrders,
  nodes,
  links,
  largestDropOff,
  onOpenOrderDetail,
}: OrderSankeyProps) {
  const [hoveredInfo, setHoveredInfo] = useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<SankeyNodeId | null>(null);

  const layout = useMemo(() => {
    if (nodes.length === 0 || totalOrders === 0) {
      return { width: 800, height: 280, positionedNodes: [], positionedLinks: [] };
    }

    // Kelompokkan node aktif berdasarkan kolom yang ada (kompres kolom kosong agar rapi)
    const uniqueCols = Array.from(new Set(nodes.map((n) => n.column))).sort((a, b) => a - b);
    const colIndexMap = new Map<number, number>(uniqueCols.map((col, idx) => [col, idx]));

    const colSpacing = 152;
    const nodeWidth = 18;
    const padX = 24;
    const padTop = 36;
    const padBottom = 36;
    const chartHeight = 250;
    const nodeGap = 16;

    const svgWidth = Math.max(760, padX * 2 + (uniqueCols.length - 1) * colSpacing + 140);
    const svgHeight = padTop + chartHeight + padBottom;

    const colBuckets = new Map<number, SankeyNodeData[]>();
    for (const node of nodes) {
      const ci = colIndexMap.get(node.column) ?? 0;
      const list = colBuckets.get(ci) ?? [];
      list.push(node);
      colBuckets.set(ci, list);
    }

    const posMap = new Map<SankeyNodeId, PositionedNode>();
    const positionedNodes: PositionedNode[] = [];

    for (const [ci, colNodes] of colBuckets.entries()) {
      // Urutkan: aliran utama di atas, drop-off di bawah
      colNodes.sort((a, b) => Number(a.isDropOff) - Number(b.isDropOff) || b.value - a.value);
      const colSum = colNodes.reduce((s, n) => s + n.value, 0);
      const totalGap = Math.max(0, colNodes.length - 1) * nodeGap;
      const usableHeight = Math.max(80, chartHeight - totalGap);
      const x = padX + ci * colSpacing;

      let cursorY = padTop;
      // Pusatkan kolom yang lebih pendek secara vertikal
      const rawHeights = colNodes.map((n) =>
        Math.max(16, (n.value / Math.max(1, colSum)) * usableHeight)
      );
      const sumHeights = rawHeights.reduce((a, b) => a + b, 0) + totalGap;
      if (sumHeights < chartHeight) {
        cursorY = padTop + (chartHeight - sumHeights) / 2;
      }

      colNodes.forEach((node, idx) => {
        const h = rawHeights[idx];
        const positioned: PositionedNode = {
          ...node,
          x,
          y: cursorY,
          width: nodeWidth,
          height: h,
        };
        posMap.set(node.id, positioned);
        positionedNodes.push(positioned);
        cursorY += h + nodeGap;
      });
    }

    // Track offset keluar & masuk per node agar ribbon tidak saling menumpuk
    const sourceOffsets = new Map<SankeyNodeId, number>();
    const targetOffsets = new Map<SankeyNodeId, number>();
    const positionedLinks: PositionedLink[] = [];

    const sortedLinks = [...links].sort((a, b) => {
      const sa = posMap.get(a.source);
      const sb = posMap.get(b.source);
      const ta = posMap.get(a.target);
      const tb = posMap.get(b.target);
      return (sa?.y ?? 0) - (sb?.y ?? 0) || (ta?.y ?? 0) - (tb?.y ?? 0);
    });

    for (const link of sortedLinks) {
      const sNode = posMap.get(link.source);
      const tNode = posMap.get(link.target);
      if (!sNode || !tNode || link.value <= 0) continue;

      const sOutTotal = links
        .filter((l) => l.source === link.source)
        .reduce((acc, l) => acc + l.value, 0);
      const tInTotal = links
        .filter((l) => l.target === link.target)
        .reduce((acc, l) => acc + l.value, 0);

      const sRibbonH = Math.max(3, (link.value / Math.max(1, sOutTotal)) * sNode.height);
      const tRibbonH = Math.max(3, (link.value / Math.max(1, tInTotal)) * tNode.height);
      const strokeWidth = Math.max(3, Math.min(sRibbonH, tRibbonH));

      const sOff = sourceOffsets.get(link.source) ?? 0;
      const tOff = targetOffsets.get(link.target) ?? 0;
      sourceOffsets.set(link.source, sOff + sRibbonH);
      targetOffsets.set(link.target, tOff + tRibbonH);

      const x0 = sNode.x + sNode.width;
      const y0 = sNode.y + Math.min(sNode.height - strokeWidth / 2, sOff + sRibbonH / 2);
      const x1 = tNode.x;
      const y1 = tNode.y + Math.min(tNode.height - strokeWidth / 2, tOff + tRibbonH / 2);
      const cx = (x0 + x1) / 2;

      positionedLinks.push({
        ...link,
        path: `M ${x0.toFixed(1)} ${y0.toFixed(1)} C ${cx.toFixed(1)} ${y0.toFixed(1)}, ${cx.toFixed(1)} ${y1.toFixed(1)}, ${x1.toFixed(1)} ${y1.toFixed(1)}`,
        strokeWidth,
        sourceLabel: sNode.label,
        targetLabel: tNode.label,
      });
    }

    return {
      width: svgWidth,
      height: svgHeight,
      positionedNodes,
      positionedLinks,
    };
  }, [nodes, links, totalOrders]);

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) ?? null,
    [nodes, selectedNodeId]
  );

  return (
    <section className="rounded-[1.75rem] border border-cocoa/14 bg-cream/45 p-5 sm:p-6">
      <div className="flex flex-col gap-3 border-b border-cocoa/12 pb-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-[0.625rem] font-semibold uppercase tracking-[0.2em] text-cocoa">
            Alur Perjalanan Pesanan (Sankey)
          </p>
          <h2 className="mt-1 font-[family-name:var(--font-display)] text-xl text-espresso">
            Konversi &amp; Titik Kebocoran Pesanan
          </h2>
          <p className="mt-0.5 text-xs text-muted">
            Klik salah satu simpul (node) untuk melihat daftar pesanan yang berada pada tahap
            tersebut.
          </p>
        </div>

        {largestDropOff ? (
          <div className="flex items-start gap-2 rounded-2xl border border-red-800/20 bg-red-50/85 px-3.5 py-2.5 text-xs text-red-950">
            <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-red-800" />
            <div>
              <p className="font-semibold">Titik Kebocoran Terbesar</p>
              <p className="text-[0.6875rem] text-red-900">
                {largestDropOff.sourceLabel} → {largestDropOff.targetLabel}:{" "}
                <strong>{largestDropOff.count} pesanan</strong> ({largestDropOff.percentageOfTotal}
                %)
              </p>
            </div>
          </div>
        ) : null}
      </div>

      {totalOrders === 0 ? (
        <div className="mt-6 flex min-h-[220px] flex-col items-center justify-center rounded-2xl border border-dashed border-cocoa/20 bg-ivory/75 p-6 text-center">
          <p className="text-sm font-medium text-espresso">Belum ada data pada rentang ini</p>
          <p className="mt-1 max-w-md text-xs text-muted">
            Diagram aliran pesanan dari Penawaran → DP 24 Jam → Produksi → Pelunasan → Selesai akan
            tampil otomatis setelah ada pesanan.
          </p>
        </div>
      ) : (
        <>
          {/* Indikator scroll horizontal untuk mobile */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[0.6875rem] text-muted">
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-espresso" />
                Alur Utama
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-red-700" />
                Drop-off (Ditolak / Timeout / Batal)
              </span>
            </div>
            <span className="lg:hidden">Geser horizontal untuk melihat seluruh alur →</span>
          </div>

          <div className="mt-3 overflow-x-auto rounded-2xl border border-cocoa/12 bg-ivory p-3">
            <svg
              aria-label={`Diagram Sankey alur ${totalOrders} pesanan Celmira Tailor`}
              className="block"
              height={layout.height}
              role="img"
              viewBox={`0 0 ${layout.width} ${layout.height}`}
              width={layout.width}
            >
              {/* Links */}
              {layout.positionedLinks.map((link) => {
                const isLargest = largestDropOff?.linkId === link.id;
                const strokeColor = link.isDropOff
                  ? isLargest
                    ? "#b91c1c"
                    : "#dc2626"
                  : "#c19a90";
                return (
                  <path
                    className="cursor-pointer transition-opacity duration-200 hover:opacity-90"
                    d={link.path}
                    fill="none"
                    key={link.id}
                    onMouseEnter={() =>
                      setHoveredInfo(
                        `${link.sourceLabel} → ${link.targetLabel}: ${link.value} pesanan (${link.percentageOfTotal}% dari total)`
                      )
                    }
                    onMouseLeave={() => setHoveredInfo(null)}
                    opacity={link.isDropOff ? 0.55 : 0.45}
                    stroke={strokeColor}
                    strokeWidth={link.strokeWidth}
                  />
                );
              })}

              {/* Nodes */}
              {layout.positionedNodes.map((node) => {
                const isSelected = selectedNodeId === node.id;
                const fillColor = node.isDropOff
                  ? "#991b1b"
                  : node.id === "pesanan_selesai"
                    ? "#2f5d46"
                    : "#3b2b25";
                return (
                  <g
                    className="cursor-pointer"
                    key={node.id}
                    onClick={() =>
                      setSelectedNodeId((prev) => (prev === node.id ? null : node.id))
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelectedNodeId((prev) => (prev === node.id ? null : node.id));
                      }
                    }}
                    onMouseEnter={() =>
                      setHoveredInfo(
                        `${node.label}: ${node.value} melewati (${node.percentageOfTotal}%), ${node.currentCount} aktif di tahap ini`
                      )
                    }
                    onMouseLeave={() => setHoveredInfo(null)}
                    role="button"
                    tabIndex={0}
                  >
                    <rect
                      fill={fillColor}
                      height={node.height}
                      rx={4}
                      stroke={isSelected ? "#c19a90" : "#fbf7f2"}
                      strokeWidth={isSelected ? 3 : 1.5}
                      width={node.width}
                      x={node.x}
                      y={node.y}
                    />
                    <text
                      fill={node.isDropOff ? "#991b1b" : "#3b2b25"}
                      fontSize="10.5"
                      fontWeight="600"
                      x={node.x + node.width + 6}
                      y={node.y + Math.min(node.height / 2, 12) + 2}
                    >
                      {node.shortLabel}
                    </text>
                    <text
                      fill="#7d6a62"
                      fontSize="9.5"
                      x={node.x + node.width + 6}
                      y={node.y + Math.min(node.height / 2, 12) + 14}
                    >
                      {node.value} ({node.percentageOfTotal}%)
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Info Bar Hover */}
          <div
            aria-live="polite"
            className="mt-3 rounded-xl border border-cocoa/12 bg-ivory px-3.5 py-2 text-xs text-muted"
          >
            {hoveredInfo ? (
              <span className="font-medium text-espresso">{hoveredInfo}</span>
            ) : (
              <span>
                Arahkan kursor ke garis/simpul untuk melihat jumlah &amp; persentase, atau klik
                simpul untuk melihat daftar pesanan.
              </span>
            )}
          </div>

          {/* Detail Pesanan pada Node Terpilih */}
          {selectedNode ? (
            <div className="mt-4 rounded-2xl border border-cocoa/18 bg-ivory p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cocoa/10 pb-3">
                <div>
                  <p className="text-[0.625rem] font-semibold uppercase tracking-[0.16em] text-cocoa">
                    Detail Simpul Terpilih
                  </p>
                  <h3 className="mt-0.5 font-[family-name:var(--font-display)] text-lg text-espresso">
                    {selectedNode.label}
                  </h3>
                  <p className="text-xs text-muted">
                    {selectedNode.value} pesanan melewati tahap ini ({selectedNode.percentageOfTotal}
                    %) · {selectedNode.currentCount} pesanan saat ini berada di tahap ini.
                  </p>
                </div>
                <button
                  className="cursor-pointer rounded-full border border-cocoa/20 px-3 py-1 text-xs text-muted hover:text-espresso"
                  onClick={() => setSelectedNodeId(null)}
                  type="button"
                >
                  Tutup
                </button>
              </div>

              {selectedNode.orders.length === 0 ? (
                <p className="mt-3 text-xs text-muted">
                  Seluruh pesanan yang melewati tahap ini telah berlanjut ke tahap berikutnya.
                </p>
              ) : (
                <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                  {selectedNode.orders.map((order) => (
                    <li
                      className="flex items-center justify-between gap-2 rounded-xl border border-cocoa/12 bg-cream/40 px-3.5 py-2.5 text-xs"
                      key={order.id}
                    >
                      <div className="min-w-0">
                        <p className="font-mono font-semibold text-espresso">{order.orderCode}</p>
                        <p className="truncate text-muted">
                          {order.customerName} · {order.categoryName}
                        </p>
                      </div>
                      <button
                        className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full bg-espresso px-3 py-1.5 text-[0.6875rem] font-medium text-ivory transition-colors hover:bg-cocoa"
                        onClick={() => onOpenOrderDetail(order.orderCode)}
                        type="button"
                      >
                        Buka
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : null}
        </>
      )}
    </section>
  );
}
