"use client";

import { useId, useMemo, useState } from "react";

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

type FlowRole = "income" | "expense" | "savings";

type EnrichedFlow = SankeyFlowItem & {
  role: FlowRole;
  percent: number;
  percentLabel: string;
  accent: string;
  ribbonStart: string;
  ribbonEnd: string;
  badgeBg: string;
  badgeText: string;
  surfaceBg: string;
  roleLabel: string;
};

type RibbonSlot = {
  top: number;
  bottom: number;
  mid: number;
  thickness: number;
};

const PALETTE = {
  ivory: "#FAF8F5",
  surface: "#FFFFFF",
  deepBrown: "#493326",
  taupe: "#B8A99A",
  dustyRose: "#C99D94",
  mutedSage: "#91A99A",
  textMuted: "#736156",
  borderSoft: "#E6DDD3",
} as const;

function formatRp(value: number): string {
  const rounded = Math.round(value);
  if (rounded < 0) {
    return `-Rp ${Math.abs(rounded).toLocaleString("id-ID")}`;
  }
  return `Rp ${rounded.toLocaleString("id-ID")}`;
}

function isSavingsItem(item: SankeyFlowItem): boolean {
  const idLower = item.id.toLowerCase();
  const labelLower = item.label.toLowerCase();
  return idLower === "kas" || labelLower.includes("sisa kas") || labelLower.includes("saldo");
}

function resolveVisualStyle(item: SankeyFlowItem, side: "left" | "right", index: number) {
  if (side === "left") {
    // Pemasukan: gradasi halus antara Deep Brown (#493326) & Muted Taupe (#B8A99A)
    const accent = index === 0 ? PALETTE.deepBrown : index === 1 ? "#7D6658" : PALETTE.taupe;
    return {
      role: "income" as const,
      roleLabel: "Sumber Pemasukan",
      accent,
      ribbonStart: index === 0 ? PALETTE.deepBrown : PALETTE.taupe,
      ribbonEnd: PALETTE.deepBrown,
      badgeBg: index === 0 ? "#F2ECE6" : "#F5F0EA",
      badgeText: PALETTE.deepBrown,
      surfaceBg: PALETTE.surface,
    };
  }

  if (isSavingsItem(item)) {
    // Jika defisit (nilai negatif), tampilkan warna dusty-rose lembut agar defisit terlihat jelas
    if (item.amount < 0) {
      return {
        role: "savings" as const,
        roleLabel: "Defisit Kas",
        accent: PALETTE.dustyRose,
        ribbonStart: PALETTE.deepBrown,
        ribbonEnd: PALETTE.dustyRose,
        badgeBg: "#F9ECEA",
        badgeText: "#8A3B32",
        surfaceBg: "#FDF8F7",
      };
    }
    // Sisa Kas positif: Muted Sage (#91A99A) agar langsung kontras secara intuitif
    return {
      role: "savings" as const,
      roleLabel: "Saldo Bersih",
      accent: PALETTE.mutedSage,
      ribbonStart: PALETTE.deepBrown,
      ribbonEnd: PALETTE.mutedSage,
      badgeBg: "#EDF3EF",
      badgeText: "#455E4F",
      surfaceBg: "#F7FAF8",
    };
  }

  // Pengeluaran: Dusty Rose (#C99D94) & aksen netral Muted Taupe (#B8A99A) untuk pos operasional/lainnya
  const useTaupeTint = index >= 3;
  return {
    role: "expense" as const,
    roleLabel: "Alokasi Pengeluaran",
    accent: useTaupeTint ? PALETTE.taupe : PALETTE.dustyRose,
    ribbonStart: PALETTE.deepBrown,
    ribbonEnd: useTaupeTint ? PALETTE.taupe : PALETTE.dustyRose,
    badgeBg: useTaupeTint ? "#F4EFEA" : "#F8EFED",
    badgeText: PALETTE.deepBrown,
    surfaceBg: PALETTE.surface,
  };
}

/**
 * Menghitung posisi tumpukan pita proporsional pada sisi node pusat
 * sehingga setiap aliran tersusun rapi tanpa saling bertumpuk.
 */
function computeStackedSlots(
  items: Array<{ amount: number }>,
  startY: number,
  endY: number,
  gap: number,
  minNonZero: number,
  minZero: number
): RibbonSlot[] {
  if (items.length === 0) return [];

  const totalGap = gap * Math.max(0, items.length - 1);
  const usableHeight = Math.max(24, endY - startY - totalGap);
  const sumAmounts = items.reduce((sum, item) => sum + Math.max(0, item.amount), 0);

  const rawHeights = items.map((item) => {
    const amount = Math.max(0, item.amount);
    if (amount <= 0) return minZero;
    if (sumAmounts <= 0) return usableHeight / items.length;
    return Math.max(minNonZero, (amount / sumAmounts) * usableHeight);
  });

  const rawTotal = rawHeights.reduce((sum, h) => sum + h, 0);
  const scale = rawTotal > 0 ? usableHeight / rawTotal : 1;

  let cursor = startY;
  return rawHeights.map((h) => {
    const thickness = Math.max(2, h * scale);
    const top = cursor;
    const bottom = cursor + thickness;
    cursor = bottom + gap;
    return {
      top,
      bottom,
      mid: (top + bottom) / 2,
      thickness,
    };
  });
}

function createRibbonPath(
  x0: number,
  y0Top: number,
  y0Bot: number,
  x1: number,
  y1Top: number,
  y1Bot: number
): string {
  const dx = x1 - x0;
  const c1x = x0 + dx * 0.46;
  const c2x = x0 + dx * 0.54;

  const r = (n: number) => Math.round(n * 10) / 10;

  return [
    `M ${r(x0)} ${r(y0Top)}`,
    `C ${r(c1x)} ${r(y0Top)}, ${r(c2x)} ${r(y1Top)}, ${r(x1)} ${r(y1Top)}`,
    `L ${r(x1)} ${r(y1Bot)}`,
    `C ${r(c2x)} ${r(y1Bot)}, ${r(c1x)} ${r(y0Bot)}, ${r(x0)} ${r(y0Bot)}`,
    "Z",
  ].join(" ");
}

function truncateLabel(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  return `${text.slice(0, maxChars - 1)}…`;
}

export function CashFlowSankey({
  incomeSources,
  allocations,
  totalIncome,
}: CashFlowSankeyProps) {
  const uid = useId().replace(/:/g, "");
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const safeTotal = Math.max(totalIncome, 1);

  const enrichedIncomes = useMemo<EnrichedFlow[]>(
    () =>
      incomeSources.map((item, idx) => {
        const pct = totalIncome > 0 ? (item.amount / safeTotal) * 100 : 0;
        const style = resolveVisualStyle(item, "left", idx);
        return {
          ...item,
          ...style,
          percent: pct,
          percentLabel: pct.toFixed(1),
        };
      }),
    [incomeSources, safeTotal, totalIncome]
  );

  const enrichedAllocations = useMemo<EnrichedFlow[]>(
    () =>
      allocations.map((item, idx) => {
        const pct = totalIncome > 0 ? (item.amount / safeTotal) * 100 : 0;
        const style = resolveVisualStyle(item, "right", idx);
        return {
          ...item,
          ...style,
          percent: pct,
          percentLabel: pct.toFixed(1),
        };
      }),
    [allocations, safeTotal, totalIncome]
  );

  const allFlows = useMemo(
    () => [...enrichedIncomes, ...enrichedAllocations],
    [enrichedIncomes, enrichedAllocations]
  );

  const activeId = hoveredId ?? selectedId;
  const activeFlow = useMemo(
    () => (activeId && activeId !== "__total__" ? allFlows.find((f) => f.id === activeId) ?? null : null),
    [activeId, allFlows]
  );
  const selectedFlow = useMemo(
    () => (selectedId ? allFlows.find((f) => f.id === selectedId) ?? null : null),
    [selectedId, allFlows]
  );

  // =========================================================================
  // GEOMETRI ADAPTIF (Proporsional, Lapang, Nol Tumpang Tindih)
  // =========================================================================
  const svgWidth = 920;
  const topOffset = 46;
  const bottomPadding = 24;

  const rightCardHeight = 50;
  const rightGap = 10;
  const rightColumnHeight =
    enrichedAllocations.length > 0
      ? enrichedAllocations.length * rightCardHeight +
        (enrichedAllocations.length - 1) * rightGap
      : 280;

  const leftCardHeight = 64;
  const leftGap = 20;
  const leftColumnHeight =
    enrichedIncomes.length > 0
      ? enrichedIncomes.length * leftCardHeight + (enrichedIncomes.length - 1) * leftGap
      : 220;

  const contentHeight = Math.max(rightColumnHeight, leftColumnHeight, 320);
  const svgHeight = topOffset + contentHeight + bottomPadding;
  const centerY = topOffset + contentHeight / 2;

  const leftStartY = centerY - leftColumnHeight / 2;
  const rightStartY = centerY - rightColumnHeight / 2;

  // Dimensi node per kolom
  const leftX = 16;
  const leftW = 216;
  const leftPortX = leftX + leftW;

  const centerW = 176;
  const centerH = Math.min(182, Math.max(146, contentHeight * 0.44));
  const centerX = (svgWidth - centerW) / 2;
  const centerTopY = centerY - centerH / 2;
  const centerLeftPortX = centerX;
  const centerRightPortX = centerX + centerW;

  const rightW = 248;
  const rightX = svgWidth - rightW - 16;
  const rightPortX = rightX;

  // Slot tumpukan pita di sisi kiri & kanan node Total Pemasukan
  const centerPortInset = 18;
  const leftCenterSlots = useMemo(
    () =>
      computeStackedSlots(
        enrichedIncomes,
        centerTopY + centerPortInset,
        centerTopY + centerH - centerPortInset,
        4,
        8,
        3
      ),
    [enrichedIncomes, centerTopY, centerH]
  );

  const rightCenterSlots = useMemo(
    () =>
      computeStackedSlots(
        enrichedAllocations,
        centerTopY + centerPortInset,
        centerTopY + centerH - centerPortInset,
        3.5,
        6,
        2.5
      ),
    [enrichedAllocations, centerTopY, centerH]
  );

  const totalExpenseSum = useMemo(
    () =>
      enrichedAllocations
        .filter((item) => item.role === "expense")
        .reduce((sum, item) => sum + item.amount, 0),
    [enrichedAllocations]
  );

  const totalSavingsSum = useMemo(
    () =>
      enrichedAllocations
        .filter((item) => item.role === "savings")
        .reduce((sum, item) => sum + item.amount, 0),
    [enrichedAllocations]
  );

  const hasCashFlowData =
    totalIncome !== 0 ||
    totalExpenseSum !== 0 ||
    totalSavingsSum !== 0 ||
    enrichedIncomes.some((item) => item.amount !== 0) ||
    enrichedAllocations.some((item) => item.amount !== 0);

  function toggleSelect(id: string) {
    setSelectedId((prev) => (prev === id ? null : id));
  }

  function handleKeyActivate(event: React.KeyboardEvent, id: string) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      toggleSelect(id);
    }
  }

  if (!hasCashFlowData) {
    return (
      <section
        aria-label="Diagram Sankey Arus Kas Celmira"
        className="rounded-[1.5rem] border border-[#E6DDD3] bg-[#FAF8F5] p-5 shadow-[0_14px_38px_-30px_rgba(73,51,38,0.45)] sm:p-6"
      >
        <div className="border-b border-[#E6DDD3] pb-4">
          <p className="text-[0.625rem] font-semibold uppercase tracking-[0.22em] text-[#736156]">
            Visualisasi Arus Kas
          </p>
          <h3 className="mt-0.5 font-[family-name:var(--font-display)] text-xl text-[#493326]">
            Aliran Pemasukan &amp; Pengeluaran
          </h3>
        </div>
        <div className="mt-5 flex min-h-[12rem] flex-col items-center justify-center rounded-2xl border border-dashed border-[#D9CCC0] bg-white/60 px-6 py-10 text-center">
          <p className="text-sm font-medium text-[#493326]">
            Belum ada transaksi arus kas pada periode ini.
          </p>
          <p className="mt-1 max-w-md text-xs leading-relaxed text-[#736156]">
            Diagram arus kas akan tampil otomatis setelah terdapat pembayaran terverifikasi atau
            catatan pengeluaran aktual pada database.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Diagram Sankey Arus Kas Celmira"
      className="rounded-[1.5rem] border border-[#E6DDD3] bg-[#FAF8F5] p-5 shadow-[0_14px_38px_-30px_rgba(73,51,38,0.45)] sm:p-6"
    >
      {/* Header & Legenda Ringkas */}
      <div className="flex flex-col gap-3 border-b border-[#E6DDD3] pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-[0.625rem] font-semibold uppercase tracking-[0.22em] text-[#736156]">
            Visualisasi Arus Kas
          </p>
          <h3 className="mt-0.5 font-[family-name:var(--font-display)] text-xl text-[#493326]">
            Diagram Sankey — Arus Kas Celmira
          </h3>
          <p className="mt-0.5 text-xs text-[#736156]">
            Arahkan kursor atau klik kategori untuk menyorot aliran, nominal, dan proporsinya.
          </p>
        </div>

        {/* Status Hover / Pilihan (Slot tetap agar tidak menggeser atau menutupi diagram) */}
        <div className="flex flex-wrap items-center gap-3">
          {activeFlow ? (
            <div
              className="inline-flex items-center gap-2 rounded-full border border-[#B8A99A]/50 bg-white px-3.5 py-1.5 text-xs text-[#493326] shadow-[0_6px_18px_-14px_rgba(73,51,38,0.5)] transition-all"
              role="status"
            >
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: activeFlow.accent }}
              />
              <span className="font-medium">{activeFlow.label}</span>
              <span className="text-[#B8A99A]">·</span>
              <strong className="font-semibold tabular-nums">{formatRp(activeFlow.amount)}</strong>
              <span
                className="rounded-full px-2 py-0.5 text-[0.6875rem] font-semibold tabular-nums"
                style={{ backgroundColor: activeFlow.badgeBg, color: activeFlow.badgeText }}
              >
                {activeFlow.percentLabel}%
              </span>
            </div>
          ) : activeId === "__total__" ? (
            <div
              className="inline-flex items-center gap-2 rounded-full border border-[#493326]/20 bg-[#493326] px-3.5 py-1.5 text-xs text-[#FAF8F5]"
              role="status"
            >
              <span>Total Pemasukan</span>
              <span className="opacity-50">·</span>
              <strong className="font-semibold tabular-nums">{formatRp(totalIncome)}</strong>
              <span className="rounded-full bg-white/15 px-2 py-0.5 text-[0.6875rem] font-semibold">
                100%
              </span>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3.5 rounded-full border border-[#E6DDD3] bg-white/80 px-3.5 py-1.5 text-[0.6875rem] text-[#736156]">
              <span className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: PALETTE.deepBrown }}
                />
                Pemasukan
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: PALETTE.dustyRose }}
                />
                Pengeluaran
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: PALETTE.mutedSage }}
                />
                Sisa Kas
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Kanvas SVG Sankey */}
      <div className="mt-4 overflow-x-auto pb-1">
        <svg
          aria-label="Diagram Sankey arus kas masuk dan alokasi pengeluaran"
          className="h-auto w-full min-w-[44rem] select-none"
          role="img"
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <filter height="140%" id={`card-shadow-${uid}`} width="130%" x="-15%" y="-15%">
              <feDropShadow
                dx="0"
                dy="4"
                floodColor="#493326"
                floodOpacity="0.06"
                stdDeviation="5"
              />
            </filter>

            <filter height="150%" id={`focal-shadow-${uid}`} width="140%" x="-20%" y="-15%">
              <feDropShadow
                dx="0"
                dy="10"
                floodColor="#493326"
                floodOpacity="0.18"
                stdDeviation="10"
              />
            </filter>

            <linearGradient id={`center-grad-${uid}`} x1="0%" x2="0%" y1="0%" y2="100%">
              <stop offset="0%" stopColor="#5A4031" />
              <stop offset="100%" stopColor={PALETTE.deepBrown} />
            </linearGradient>

            {enrichedIncomes.map((src) => (
              <linearGradient
                id={`grad-in-${uid}-${src.id}`}
                key={`grad-in-${src.id}`}
                x1="0%"
                x2="100%"
                y1="0%"
                y2="0%"
              >
                <stop offset="0%" stopColor={src.ribbonStart} stopOpacity="0.85" />
                <stop offset="100%" stopColor={src.ribbonEnd} stopOpacity="0.65" />
              </linearGradient>
            ))}

            {enrichedAllocations.map((alloc) => (
              <linearGradient
                id={`grad-out-${uid}-${alloc.id}`}
                key={`grad-out-${alloc.id}`}
                x1="0%"
                x2="100%"
                y1="0%"
                y2="0%"
              >
                <stop offset="0%" stopColor={alloc.ribbonStart} stopOpacity="0.58" />
                <stop offset="100%" stopColor={alloc.ribbonEnd} stopOpacity="0.9" />
              </linearGradient>
            ))}
          </defs>

          {/* Label Kolom Editorial */}
          <g
            fill={PALETTE.textMuted}
            fontFamily="var(--font-sans)"
            fontSize="9.5"
            fontWeight="600"
            letterSpacing="0.16em"
          >
            <text x={leftX + 4} y="24">
              SUMBER PEMASUKAN
            </text>
            <text textAnchor="middle" x={svgWidth / 2} y="24">
              ARUS KAS MASUK
            </text>
            <text textAnchor="end" x={rightX + rightW - 4} y="24">
              ALOKASI &amp; SISA KAS
            </text>
          </g>

          {/* ================================================================
              LAPISAN 1: PITA ALIRAN SANKEY (Kiri -> Pusat & Pusat -> Kanan)
             ================================================================ */}
          <g>
            {enrichedIncomes.map((src, idx) => {
              const cardY = leftStartY + idx * (leftCardHeight + leftGap);
              const cardMidY = cardY + leftCardHeight / 2;
              const slot = leftCenterSlots[idx];
              if (!slot) return null;

              // Ketebalan pita pada sisi kartu mengikuti ketebalan slot pusat secara proporsional
              const halfSrc = Math.min(leftCardHeight * 0.34, slot.thickness / 2);
              const pathD = createRibbonPath(
                leftPortX - 2,
                cardMidY - halfSrc,
                cardMidY + halfSrc,
                centerLeftPortX + 2,
                slot.top,
                slot.bottom
              );

              const isHighlighted = activeId === src.id || activeId === "__total__";
              const isDimmed = Boolean(activeId) && !isHighlighted;

              return (
                <path
                  className="cursor-pointer transition-all duration-300"
                  d={pathD}
                  fill={`url(#grad-in-${uid}-${src.id})`}
                  fillOpacity={isHighlighted ? 0.78 : isDimmed ? 0.14 : 0.44}
                  key={`ribbon-in-${src.id}`}
                  onClick={() => toggleSelect(src.id)}
                  onMouseEnter={() => setHoveredId(src.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  stroke={isHighlighted ? src.accent : "none"}
                  strokeOpacity={isHighlighted ? 0.55 : 0}
                  strokeWidth={isHighlighted ? 1 : 0}
                />
              );
            })}

            {enrichedAllocations.map((alloc, idx) => {
              const cardY = rightStartY + idx * (rightCardHeight + rightGap);
              const cardMidY = cardY + rightCardHeight / 2;
              const slot = rightCenterSlots[idx];
              if (!slot) return null;

              const halfTarget = Math.min(rightCardHeight * 0.34, slot.thickness / 2);
              const pathD = createRibbonPath(
                centerRightPortX - 2,
                slot.top,
                slot.bottom,
                rightPortX + 2,
                cardMidY - halfTarget,
                cardMidY + halfTarget
              );

              const isHighlighted = activeId === alloc.id || activeId === "__total__";
              const isDimmed = Boolean(activeId) && !isHighlighted;

              return (
                <path
                  className="cursor-pointer transition-all duration-300"
                  d={pathD}
                  fill={`url(#grad-out-${uid}-${alloc.id})`}
                  fillOpacity={isHighlighted ? 0.8 : isDimmed ? 0.14 : 0.46}
                  key={`ribbon-out-${alloc.id}`}
                  onClick={() => toggleSelect(alloc.id)}
                  onMouseEnter={() => setHoveredId(alloc.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  stroke={isHighlighted ? alloc.accent : "none"}
                  strokeOpacity={isHighlighted ? 0.6 : 0}
                  strokeWidth={isHighlighted ? 1 : 0}
                />
              );
            })}
          </g>

          {/* ================================================================
              LAPISAN 2: NODE KIRI — SUMBER PEMASUKAN
             ================================================================ */}
          <g>
            {enrichedIncomes.map((src, idx) => {
              const y = leftStartY + idx * (leftCardHeight + leftGap);
              const isFocused = activeId === src.id;
              const isDimmed = Boolean(activeId) && activeId !== "__total__" && !isFocused;

              return (
                <g
                  aria-label={`${src.label}: ${formatRp(src.amount)} (${src.percentLabel}%)`}
                  className="cursor-pointer focus:outline-none"
                  key={`node-in-${src.id}`}
                  onClick={() => toggleSelect(src.id)}
                  onKeyDown={(e) => handleKeyActivate(e, src.id)}
                  onMouseEnter={() => setHoveredId(src.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  opacity={isDimmed ? 0.55 : 1}
                  role="button"
                  tabIndex={0}
                >
                  <rect
                    fill={src.surfaceBg}
                    filter={`url(#card-shadow-${uid})`}
                    height={leftCardHeight}
                    rx="13"
                    stroke={isFocused ? PALETTE.deepBrown : PALETTE.borderSoft}
                    strokeWidth={isFocused ? 1.6 : 1}
                    width={leftW}
                    x={leftX}
                    y={y}
                  />

                  {/* Aksen vertikal elegan di sisi kiri */}
                  <rect
                    fill={src.accent}
                    height={leftCardHeight - 20}
                    rx="2.5"
                    width="4"
                    x={leftX + 10}
                    y={y + 10}
                  />

                  {/* Nama kategori */}
                  <text
                    fill={PALETTE.textMuted}
                    fontFamily="var(--font-sans)"
                    fontSize="10.5"
                    fontWeight="600"
                    x={leftX + 23}
                    y={y + 24}
                  >
                    {truncateLabel(src.label, 21)}
                  </text>

                  {/* Nominal */}
                  <text
                    fill={PALETTE.deepBrown}
                    fontFamily="var(--font-sans)"
                    fontSize="13"
                    fontWeight="700"
                    x={leftX + 23}
                    y={y + 45}
                  >
                    {formatRp(src.amount)}
                  </text>

                  {/* Pill persentase */}
                  <rect
                    fill={src.badgeBg}
                    height="20"
                    rx="10"
                    width="46"
                    x={leftX + leftW - 56}
                    y={y + 12}
                  />
                  <text
                    dominantBaseline="central"
                    fill={src.badgeText}
                    fontFamily="var(--font-sans)"
                    fontSize="9.5"
                    fontWeight="600"
                    textAnchor="middle"
                    x={leftX + leftW - 33}
                    y={y + 22}
                  >
                    {src.percentLabel}%
                  </text>
                </g>
              );
            })}
          </g>

          {/* ================================================================
              LAPISAN 3: NODE PUSAT — TOTAL PEMASUKAN (Focal Point)
             ================================================================ */}
          <g
            aria-label={`Total Pemasukan: ${formatRp(totalIncome)}`}
            className="cursor-pointer focus:outline-none"
            onClick={() => setSelectedId(null)}
            onMouseEnter={() => setHoveredId("__total__")}
            onMouseLeave={() => setHoveredId(null)}
            role="button"
            tabIndex={0}
          >
            <rect
              fill={`url(#center-grad-${uid})`}
              filter={`url(#focal-shadow-${uid})`}
              height={centerH}
              rx="16"
              stroke={activeId === "__total__" ? PALETTE.taupe : "rgba(250,248,245,0.16)"}
              strokeWidth={activeId === "__total__" ? 1.8 : 1}
              width={centerW}
              x={centerX}
              y={centerTopY}
            />

            {/* Garis dekoratif halus bagian atas */}
            <line
              stroke={PALETTE.taupe}
              strokeOpacity="0.45"
              strokeWidth="1.5"
              x1={centerX + 56}
              x2={centerX + centerW - 56}
              y1={centerTopY + 26}
              y2={centerTopY + 26}
            />

            <text
              fill={PALETTE.taupe}
              fontFamily="var(--font-sans)"
              fontSize="9.5"
              fontWeight="600"
              letterSpacing="0.18em"
              textAnchor="middle"
              x={centerX + centerW / 2}
              y={centerTopY + 48}
            >
              TOTAL PEMASUKAN
            </text>

            <text
              fill={PALETTE.ivory}
              fontFamily="var(--font-display)"
              fontSize="18"
              fontWeight="600"
              textAnchor="middle"
              x={centerX + centerW / 2}
              y={centerTopY + 78}
            >
              {formatRp(totalIncome)}
            </text>

            <line
              stroke={PALETTE.ivory}
              strokeOpacity="0.14"
              strokeWidth="1"
              x1={centerX + 24}
              x2={centerX + centerW - 24}
              y1={centerTopY + 98}
              y2={centerTopY + 98}
            />

            <text
              fill={PALETTE.ivory}
              fillOpacity="0.8"
              fontFamily="var(--font-sans)"
              fontSize="9.5"
              fontWeight="500"
              textAnchor="middle"
              x={centerX + centerW / 2}
              y={centerTopY + 118}
            >
              Pengeluaran {totalIncome > 0 ? ((totalExpenseSum / safeTotal) * 100).toFixed(1) : "0.0"}%
            </text>
            <text
              fill={totalSavingsSum < 0 ? PALETTE.dustyRose : PALETTE.mutedSage}
              fontFamily="var(--font-sans)"
              fontSize="9.5"
              fontWeight="600"
              textAnchor="middle"
              x={centerX + centerW / 2}
              y={centerTopY + 135}
            >
              {totalSavingsSum < 0 ? "Defisit" : "Sisa Kas"}{" "}
              {totalIncome > 0 ? ((totalSavingsSum / safeTotal) * 100).toFixed(1) : "0.0"}%
            </text>
          </g>

          {/* ================================================================
              LAPISAN 4: NODE KANAN — ALOKASI PENGELUARAN & SISA KAS
             ================================================================ */}
          <g>
            {enrichedAllocations.map((alloc, idx) => {
              const y = rightStartY + idx * (rightCardHeight + rightGap);
              const isFocused = activeId === alloc.id;
              const isDimmed = Boolean(activeId) && activeId !== "__total__" && !isFocused;
              const isSavings = alloc.role === "savings";
              const isDeficit = isSavings && alloc.amount < 0;

              return (
                <g
                  aria-label={`${alloc.label}: ${formatRp(alloc.amount)} (${alloc.percentLabel}%)`}
                  className="cursor-pointer focus:outline-none"
                  key={`node-out-${alloc.id}`}
                  onClick={() => toggleSelect(alloc.id)}
                  onKeyDown={(e) => handleKeyActivate(e, alloc.id)}
                  onMouseEnter={() => setHoveredId(alloc.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  opacity={isDimmed ? 0.55 : 1}
                  role="button"
                  tabIndex={0}
                >
                  <rect
                    fill={alloc.surfaceBg}
                    filter={`url(#card-shadow-${uid})`}
                    height={rightCardHeight}
                    rx="12"
                    stroke={
                      isFocused
                        ? isDeficit
                          ? "#8A3B32"
                          : isSavings
                            ? "#5F7E6B"
                            : PALETTE.deepBrown
                        : isDeficit
                          ? "#DFB5AF"
                          : isSavings
                            ? "#C7D8CD"
                            : PALETTE.borderSoft
                    }
                    strokeWidth={isFocused ? 1.6 : 1}
                    width={rightW}
                    x={rightX}
                    y={y}
                  />

                  {/* Aksen vertikal di sisi kiri kartu kanan */}
                  <rect
                    fill={alloc.accent}
                    height={rightCardHeight - 16}
                    rx="2"
                    width="4"
                    x={rightX + 9}
                    y={y + 8}
                  />

                  {/* Nama kategori */}
                  <text
                    fill={PALETTE.deepBrown}
                    fontFamily="var(--font-sans)"
                    fontSize="11"
                    fontWeight="600"
                    x={rightX + 21}
                    y={y + 20}
                  >
                    {truncateLabel(alloc.label, 22)}
                  </text>

                  {/* Nominal */}
                  <text
                    fill={isDeficit ? "#8A3B32" : isSavings ? "#455E4F" : PALETTE.textMuted}
                    fontFamily="var(--font-sans)"
                    fontSize="11"
                    fontWeight={isSavings ? "600" : "500"}
                    x={rightX + 21}
                    y={y + 38}
                  >
                    {formatRp(alloc.amount)}
                  </text>

                  {/* Pill persentase */}
                  <rect
                    fill={alloc.badgeBg}
                    height="20"
                    rx="10"
                    width="46"
                    x={rightX + rightW - 55}
                    y={y + (rightCardHeight - 20) / 2}
                  />
                  <text
                    dominantBaseline="central"
                    fill={alloc.badgeText}
                    fontFamily="var(--font-sans)"
                    fontSize="9.5"
                    fontWeight="600"
                    textAnchor="middle"
                    x={rightX + rightW - 32}
                    y={y + rightCardHeight / 2}
                  >
                    {alloc.percentLabel}%
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      {/* Panel Detail Kategori yang Dipilih (Bersih & Tidak Mengganggu Diagram) */}
      {selectedFlow ? (
        <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-[#E6DDD3] bg-white px-4 py-3.5 shadow-[0_10px_28px_-24px_rgba(73,51,38,0.5)] sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[0.625rem] font-semibold uppercase tracking-[0.14em]"
                style={{ backgroundColor: selectedFlow.badgeBg, color: selectedFlow.badgeText }}
              >
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: selectedFlow.accent }}
                />
                {selectedFlow.roleLabel}
              </span>
              <span className="text-sm font-semibold text-[#493326]">{selectedFlow.label}</span>
            </div>
            <p className="text-xs text-[#736156]">
              Nominal:{" "}
              <strong className="font-semibold text-[#493326] tabular-nums">
                {formatRp(selectedFlow.amount)}
              </strong>{" "}
              · Kontribusi{" "}
              <strong className="font-semibold text-[#493326] tabular-nums">
                {selectedFlow.percentLabel}%
              </strong>{" "}
              dari total pemasukan ({formatRp(totalIncome)})
            </p>
          </div>

          <div className="flex items-center justify-between gap-4 sm:justify-end">
            <div className="w-full max-w-[9rem] sm:w-28">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#FAF8F5]">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.min(100, Math.max(2, Math.abs(selectedFlow.percent)))}%`,
                    backgroundColor: selectedFlow.accent,
                  }}
                />
              </div>
            </div>
            <button
              className="cursor-pointer rounded-full border border-[#E6DDD3] px-3.5 py-1.5 text-xs font-medium text-[#736156] transition-colors hover:border-[#493326] hover:text-[#493326]"
              onClick={() => setSelectedId(null)}
              type="button"
            >
              Tutup
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
