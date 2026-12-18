"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  FileText,
  Receipt,
  TrendingDown,
  TrendingUp,
  Wallet,
  X,
} from "lucide-react";
import { formatRpSigned, type PeriodDateBounds } from "@/lib/finance-summary";

type FinancialPieChartProps = {
  totalIncome: number;
  totalExpense: number;
  cashBalance: number;
  totalUnpaid: number;
  totalInvoices: number;
  netProfit: number;
  periodBounds: PeriodDateBounds;
};

type MetricKey =
  | "income"
  | "expense"
  | "cash"
  | "unpaid"
  | "invoices"
  | "profit";

export function FinancialPieChart({
  totalIncome,
  totalExpense,
  cashBalance,
  totalUnpaid,
  totalInvoices,
  netProfit,
  periodBounds,
}: FinancialPieChartProps) {
  const [selectedKey, setSelectedKey] = useState<MetricKey | null>(null);
  const [hoveredKey, setHoveredKey] = useState<MetricKey | null>(null);
  const [isClosing, setIsClosing] = useState(false);

  const closeModal = useCallback(() => {
    setIsClosing(true);
    window.setTimeout(() => {
      setSelectedKey(null);
      setIsClosing(false);
    }, 160);
  }, []);

  const openCategory = useCallback((key: MetricKey) => {
    setIsClosing(false);
    setSelectedKey(key);
  }, []);

  useEffect(() => {
    if (!selectedKey) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeModal();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedKey, closeModal]);

  const segments = [
    {
      key: "income" as const,
      label: "Total Pemasukan",
      shortLabel: "Pemasukan",
      value: formatRpSigned(totalIncome),
      description:
        "Total pembayaran DP dan pelunasan yang telah diverifikasi admin pada periode yang dipilih.",
      icon: TrendingUp,
      color: "#493326",
      negative: false,
    },
    {
      key: "expense" as const,
      label: "Total Pengeluaran",
      shortLabel: "Pengeluaran",
      value: formatRpSigned(totalExpense),
      description:
        "Akumulasi biaya bahan baku, produksi, ongkos kirim, dan operasional aktif pada periode yang dipilih.",
      icon: TrendingDown,
      color: "#735347",
      negative: false,
    },
    {
      key: "cash" as const,
      label: "Saldo Kas",
      shortLabel: "Saldo Kas",
      value: formatRpSigned(cashBalance),
      description:
        "Posisi kas bersih Celmira termasuk saldo awal periode berjalan.",
      icon: Wallet,
      color: "#9C7B6E",
      negative: cashBalance < 0,
    },
    {
      key: "unpaid" as const,
      label: "Tagihan Belum Dibayar",
      shortLabel: "Belum Dibayar",
      value: formatRpSigned(totalUnpaid),
      description:
        "Total sisa kewajiban pembayaran pelanggan dari invoice aktif yang belum dilunasi.",
      icon: Receipt,
      color: "#C28C8E",
      negative: false,
    },
    {
      key: "invoices" as const,
      label: "Total Invoice",
      shortLabel: "Total Invoice",
      value: String(totalInvoices),
      description:
        "Jumlah keseluruhan invoice pesanan aktif yang tercatat pada periode yang dipilih.",
      icon: FileText,
      color: "#CBB6A4",
      negative: false,
    },
    {
      key: "profit" as const,
      label: "Keuntungan Bersih",
      shortLabel: "Laba Bersih",
      value: formatRpSigned(netProfit),
      description:
        "Selisih antara total pemasukan terverifikasi dikurangi total pengeluaran pada periode yang dipilih.",
      icon: CheckCircle2,
      color: "#DFCFC0",
      negative: netProfit < 0,
    },
  ];

  // 6 segmen ukuran sama (60 derajat per segmen) sebagai menu visual interaktif
  const cx = 140;
  const cy = 140;
  const outerR = 118;
  const innerR = 60;
  const rad = (deg: number) => (deg * Math.PI) / 180;

  const builtSegments = segments.map((seg, idx) => {
    const startDeg = -90 + idx * 60;
    const endDeg = startDeg + 60;
    const midDeg = startDeg + 30;

    const x1 = cx + outerR * Math.cos(rad(startDeg));
    const y1 = cy + outerR * Math.sin(rad(startDeg));
    const x2 = cx + outerR * Math.cos(rad(endDeg));
    const y2 = cy + outerR * Math.sin(rad(endDeg));

    const ix1 = cx + innerR * Math.cos(rad(endDeg));
    const iy1 = cy + innerR * Math.sin(rad(endDeg));
    const ix2 = cx + innerR * Math.cos(rad(startDeg));
    const iy2 = cy + innerR * Math.sin(rad(startDeg));

    const d = [
      `M ${x1.toFixed(2)} ${y1.toFixed(2)}`,
      `A ${outerR} ${outerR} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`,
      `L ${ix1.toFixed(2)} ${iy1.toFixed(2)}`,
      `A ${innerR} ${innerR} 0 0 0 ${ix2.toFixed(2)} ${iy2.toFixed(2)}`,
      "Z",
    ].join(" ");

    const popDx = Math.cos(rad(midDeg)) * 7;
    const popDy = Math.sin(rad(midDeg)) * 7;

    return { ...seg, d, popDx, popDy };
  });

  const activeSegment = segments.find((s) => s.key === selectedKey) ?? null;

  return (
    <>
      <section className="rounded-2xl border border-cocoa/16 bg-ivory p-5 shadow-2xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cocoa/10 pb-3.5">
          <div>
            <h2 className="font-[family-name:var(--font-display)] text-lg text-espresso">
              Ringkasan Keuangan Interaktif
            </h2>
            <p className="text-xs text-muted">
              Klik salah satu segmen diagram untuk melihat detail indikator keuangan periode aktif.
            </p>
          </div>
          <span className="rounded-full border border-cocoa/18 bg-cream/60 px-3 py-1 text-[0.6875rem] font-medium text-cocoa">
            6 Kategori Keuangan
          </span>
        </div>

        <div className="mt-4 grid items-center gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-8">
          {/* Interactive 6-Segment Donut / Pie Chart (diperbesar ~20-25% sebagai fokus utama) */}
          <div className="flex justify-center">
            <svg
              aria-label="Diagram pie interaktif 6 kategori keuangan Celmira"
              className="h-72 w-72 overflow-visible sm:h-[21rem] sm:w-[21rem]"
              role="img"
              viewBox="0 0 280 280"
            >
              {builtSegments.map((seg) => {
                const isHovered = hoveredKey === seg.key;
                const isSelected = selectedKey === seg.key;
                const popped = isHovered || isSelected;
                return (
                  <g
                    aria-label={`Lihat detail ${seg.label}`}
                    className="cursor-pointer outline-none"
                    key={seg.key}
                    onClick={() => openCategory(seg.key)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        openCategory(seg.key);
                      }
                    }}
                    onMouseEnter={() => setHoveredKey(seg.key)}
                    onMouseLeave={() => setHoveredKey(null)}
                    role="button"
                    style={{
                      transform: popped
                        ? `translate(${seg.popDx.toFixed(1)}px, ${seg.popDy.toFixed(1)}px) scale(1.02)`
                        : "translate(0px, 0px) scale(1)",
                      transformOrigin: `${cx}px ${cy}px`,
                      transition: "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)",
                    }}
                    tabIndex={0}
                  >
                    <path
                      d={seg.d}
                      fill={seg.color}
                      stroke="#FCF9F4"
                      strokeWidth={isSelected ? 3.5 : 2.5}
                      style={{
                        filter: popped
                          ? "drop-shadow(0 6px 12px rgba(73, 51, 38, 0.22))"
                          : "none",
                        transition: "filter 220ms ease",
                      }}
                    >
                      <title>{seg.label} — Klik untuk melihat detail</title>
                    </path>
                  </g>
                );
              })}

              {/* Center label */}
              <circle cx={cx} cy={cy} fill="#FCF9F4" r={innerR - 2} />
              <text
                className="fill-espresso text-[9px] font-semibold uppercase tracking-[0.14em]"
                textAnchor="middle"
                x={cx}
                y={cy - 10}
              >
                RINGKASAN
              </text>
              <text
                className="fill-espresso text-[9px] font-semibold uppercase tracking-[0.14em]"
                textAnchor="middle"
                x={cx}
                y={cy + 2}
              >
                KEUANGAN
              </text>
              <text
                className="fill-muted text-[7.5px]"
                textAnchor="middle"
                x={cx}
                y={cy + 16}
              >
                Pilih salah satu segmen
              </text>
            </svg>
          </div>

          {/* Legend interaktif minimalis */}
          <ul className="divide-y divide-cocoa/10">
            {segments.map((seg) => {
              const Icon = seg.icon;
              const isHighlighted = hoveredKey === seg.key || selectedKey === seg.key;
              return (
                <li key={seg.key}>
                  <button
                    className={`group flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors duration-200 ${
                      isHighlighted
                        ? "bg-cream/75 text-espresso"
                        : "text-espresso/90 hover:bg-cream/45"
                    }`}
                    onClick={() => openCategory(seg.key)}
                    onMouseEnter={() => setHoveredKey(seg.key)}
                    onMouseLeave={() => setHoveredKey(null)}
                    type="button"
                  >
                    <span
                      aria-hidden="true"
                      className={`h-3 w-3 shrink-0 rounded-full border border-espresso/15 transition-transform duration-200 ${
                        isHighlighted ? "scale-125" : ""
                      }`}
                      style={{ backgroundColor: seg.color }}
                    />
                    <Icon className="h-3.5 w-3.5 shrink-0 text-cocoa" />
                    <span className="flex-1 text-xs font-medium">{seg.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* Single-Category Pop-up / Modal */}
      {activeSegment ? (
        <div
          aria-labelledby="single-finance-modal-title"
          aria-modal="true"
          className={`fixed inset-0 z-50 flex items-center justify-center bg-espresso/45 p-4 backdrop-blur-[2px] transition-opacity duration-200 motion-reduce:transition-none ${
            isClosing ? "opacity-0" : "opacity-100"
          }`}
          onClick={closeModal}
          role="dialog"
        >
          <div
            className={`w-full max-w-md rounded-3xl border border-cocoa/20 bg-[#FCF9F4] p-6 shadow-2xl transition-all duration-200 ease-out motion-reduce:transition-none ${
              isClosing ? "scale-95 opacity-0" : "scale-100 opacity-100"
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-cocoa/12 pb-4">
              <div className="flex items-center gap-3">
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-ivory shadow-2xs"
                  style={{ backgroundColor: activeSegment.color }}
                >
                  <activeSegment.icon className="h-5 w-5" />
                </span>
                <div>
                  <h3
                    className="font-[family-name:var(--font-display)] text-xl text-espresso"
                    id="single-finance-modal-title"
                  >
                    {activeSegment.label}
                  </h3>
                  <p className="text-[0.6875rem] text-muted">
                    Periode: {periodBounds.from} s.d. {periodBounds.to}
                  </p>
                </div>
              </div>
              <button
                aria-label="Tutup pop-up"
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-cocoa/20 bg-ivory text-espresso transition-colors hover:border-espresso hover:bg-cream"
                onClick={closeModal}
                type="button"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 rounded-2xl border border-cocoa/14 bg-ivory p-5">
              <p className="text-[0.6875rem] font-medium uppercase tracking-[0.14em] text-cocoa/80">
                Nilai Aktual
              </p>
              <p
                className={`mt-2 font-[family-name:var(--font-display)] text-3xl ${
                  activeSegment.negative ? "text-[#8A3B32]" : "text-espresso"
                }`}
              >
                {activeSegment.value}
              </p>
              <p className="mt-3 text-xs leading-relaxed text-muted">
                {activeSegment.description}
              </p>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
