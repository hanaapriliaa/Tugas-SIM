"use client";

import { useState } from "react";

export type SankeyFlowItem = {
  id: string;
  label: string;
  amount: number;
  color: string;
};

type CashFlowSankeyProps = {
  incomeSources: SankeyFlowItem[];
  allocations: SankeyFlowItem[];
  totalIncome: number;
};

function formatRp(value: number): string {
  return `Rp ${Math.round(value).toLocaleString("id-ID")}`;
}

export function CashFlowSankey({
  incomeSources,
  allocations,
  totalIncome,
}: CashFlowSankeyProps) {
  const [hovered, setHovered] = useState<{
    label: string;
    amount: number;
    percent: string;
  } | null>(null);
  const [selectedNode, setSelectedNode] = useState<SankeyFlowItem | null>(null);

  const safeTotal = Math.max(totalIncome, 1);

  return (
    <div className="rounded-2xl border border-cocoa/15 bg-ivory p-5 shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-[family-name:var(--font-display)] text-lg text-espresso">
            Diagram Sankey — Arus Kas Celmira
          </h3>
          <p className="text-xs text-muted">
            Arahkan kursor atau klik kategori untuk melihat detail nominal dan persentase.
          </p>
        </div>
        {hovered ? (
          <div className="rounded-full border border-cocoa/20 bg-cream px-3.5 py-1 text-xs font-medium text-espresso">
            {hovered.label}: <strong>{formatRp(hovered.amount)}</strong> ({hovered.percent}%)
          </div>
        ) : null}
      </div>

      <div className="mt-4 overflow-x-auto">
        <svg
          aria-label="Diagram Sankey arus kas masuk dan alokasi pengeluaran"
          className="h-auto w-full min-w-[40rem]"
          viewBox="0 0 760 320"
        >
          {/* Left: Income Sources -> Center: Total Pemasukan */}
          {incomeSources.map((src, idx) => {
            const y1 = 44 + idx * 96;
            const y2 = 130 + idx * 24;
            const pct = ((src.amount / safeTotal) * 100).toFixed(1);
            const strokeW = Math.max(4, Math.min(28, (src.amount / safeTotal) * 42));
            return (
              <g key={src.id}>
                <path
                  className="cursor-pointer transition-opacity hover:opacity-80"
                  d={`M 165 ${y1 + 18} C 260 ${y1 + 18}, 270 ${y2}, 330 ${y2}`}
                  fill="none"
                  onClick={() => setSelectedNode(src)}
                  onMouseEnter={() =>
                    setHovered({ label: src.label, amount: src.amount, percent: pct })
                  }
                  onMouseLeave={() => setHovered(null)}
                  stroke={src.color}
                  strokeOpacity={0.55}
                  strokeWidth={strokeW}
                />
                <g
                  className="cursor-pointer"
                  onClick={() => setSelectedNode(src)}
                  onMouseEnter={() =>
                    setHovered({ label: src.label, amount: src.amount, percent: pct })
                  }
                  onMouseLeave={() => setHovered(null)}
                >
                  <rect
                    fill="#fffdf9"
                    height="36"
                    rx="10"
                    stroke={src.color}
                    strokeWidth="1.5"
                    width="155"
                    x="10"
                    y={y1}
                  />
                  <text fill="#2c1e16" fontSize="11" fontWeight="600" x="20" y={y1 + 15}>
                    {src.label}
                  </text>
                  <text fill="#6b584c" fontSize="10" x="20" y={y1 + 29}>
                    {formatRp(src.amount)}
                  </text>
                </g>
              </g>
            );
          })}

          {/* Center: Total Pemasukan */}
          <g>
            <rect
              fill="#3d2b1f"
              height="96"
              rx="14"
              width="130"
              x="330"
              y="112"
            />
            <text
              fill="#f9f5ee"
              fontSize="10"
              fontWeight="600"
              textAnchor="middle"
              x="395"
              y="148"
            >
              TOTAL PEMASUKAN
            </text>
            <text
              fill="#f9f5ee"
              fontSize="13"
              fontWeight="700"
              textAnchor="middle"
              x="395"
              y="170"
            >
              {formatRp(totalIncome)}
            </text>
          </g>

          {/* Center -> Right: Allocations & Sisa Kas */}
          {allocations.map((alloc, idx) => {
            const y2 = 16 + idx * 42;
            const y1 = 122 + idx * 12;
            const pct = ((alloc.amount / safeTotal) * 100).toFixed(1);
            const strokeW = Math.max(3, Math.min(24, (alloc.amount / safeTotal) * 38));
            return (
              <g key={alloc.id}>
                <path
                  className="cursor-pointer transition-opacity hover:opacity-80"
                  d={`M 460 ${y1} C 520 ${y1}, 530 ${y2 + 16}, 585 ${y2 + 16}`}
                  fill="none"
                  onClick={() => setSelectedNode(alloc)}
                  onMouseEnter={() =>
                    setHovered({ label: alloc.label, amount: alloc.amount, percent: pct })
                  }
                  onMouseLeave={() => setHovered(null)}
                  stroke={alloc.color}
                  strokeOpacity={0.55}
                  strokeWidth={strokeW}
                />
                <g
                  className="cursor-pointer"
                  onClick={() => setSelectedNode(alloc)}
                  onMouseEnter={() =>
                    setHovered({ label: alloc.label, amount: alloc.amount, percent: pct })
                  }
                  onMouseLeave={() => setHovered(null)}
                >
                  <rect
                    fill="#fffdf9"
                    height="32"
                    rx="9"
                    stroke={alloc.color}
                    strokeWidth="1.5"
                    width="165"
                    x="585"
                    y={y2}
                  />
                  <text fill="#2c1e16" fontSize="10.5" fontWeight="600" x="595" y={y2 + 13}>
                    {alloc.label}
                  </text>
                  <text fill="#6b584c" fontSize="9.5" x="595" y={y2 + 26}>
                    {formatRp(alloc.amount)} ({pct}%)
                  </text>
                </g>
              </g>
            );
          })}
        </svg>
      </div>

      {selectedNode ? (
        <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-cocoa/15 bg-cream/55 px-4 py-2.5 text-xs">
          <span>
            Detail Kategori <strong>{selectedNode.label}</strong>: {formatRp(selectedNode.amount)} (
            {((selectedNode.amount / safeTotal) * 100).toFixed(1)}% dari total pemasukan)
          </span>
          <button
            className="cursor-pointer text-cocoa underline underline-offset-4 hover:text-espresso"
            onClick={() => setSelectedNode(null)}
            type="button"
          >
            Tutup
          </button>
        </div>
      ) : null}
    </div>
  );
}
