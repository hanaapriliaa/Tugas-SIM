"use client";

import { AlertCircleIcon, ArrowRight, ShieldIcon } from "@/components/ui/icons";
import type { DecisionPriority, DecisionRecommendation } from "@/lib/admin-analytics";

type DecisionSupportPanelProps = {
  decisions: DecisionRecommendation[];
  totalOrders: number;
  onNavigateTab: (tab: "orders" | "schedule" | "templates", orderCode?: string) => void;
};

function priorityBadgeStyle(priority: DecisionPriority): { label: string; className: string } {
  if (priority === "tinggi") {
    return {
      label: "Prioritas Tinggi",
      className: "border-red-800/25 bg-red-50 text-red-900",
    };
  }
  if (priority === "sedang") {
    return {
      label: "Prioritas Sedang",
      className: "border-amber-800/25 bg-amber-50 text-amber-900",
    };
  }
  return {
    label: "Prioritas Rendah",
    className: "border-emerald-800/25 bg-emerald-50 text-emerald-900",
  };
}

export function DecisionSupportPanel({
  decisions,
  totalOrders,
  onNavigateTab,
}: DecisionSupportPanelProps) {
  return (
    <section className="rounded-[1.75rem] border border-cocoa/14 bg-cream/45 p-5 sm:p-6">
      <div className="flex flex-col gap-3 border-b border-cocoa/12 pb-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-[0.625rem] font-semibold uppercase tracking-[0.2em] text-cocoa">
            Decision Support Berbasis Aturan
          </p>
          <h2 className="mt-1 font-[family-name:var(--font-display)] text-xl text-espresso">
            Rekomendasi Keputusan Operasional
          </h2>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-muted">
            <ShieldIcon className="h-3.5 w-3.5 shrink-0 text-cocoa" />
            Rekomendasi otomatis berbasis aturan; keputusan akhir tetap di tangan admin.
          </p>
        </div>

        <span className="w-fit rounded-full border border-cocoa/20 bg-ivory px-3 py-1 text-[0.6875rem] font-medium text-cocoa">
          {decisions.length} rekomendasi aktif
        </span>
      </div>

      {decisions.length === 0 ? (
        <div className="mt-5 flex items-start gap-3 rounded-2xl border border-cocoa/14 bg-ivory p-5 text-xs leading-relaxed text-muted">
          <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-cocoa" />
          <div>
            <p className="font-semibold text-espresso">
              {totalOrders === 0
                ? "Belum ada data pada rentang ini"
                : "Seluruh indikator operasional berada dalam batas aman"}
            </p>
            <p className="mt-1">
              {totalOrders === 0
                ? "Rekomendasi keputusan akan muncul otomatis berdasarkan data pesanan, verifikasi DP, kapasitas produksi, dan piutang pelunasan di D1."
                : "Tidak ada pesanan overdue DP, bukti tertunda, bottleneck produksi, maupun peringatan kapasitas pada rentang ini."}
            </p>
          </div>
        </div>
      ) : (
        <ul className="mt-5 grid gap-4 md:grid-cols-2">
          {decisions.map((item) => {
            const badge = priorityBadgeStyle(item.priority);
            return (
              <li
                className="flex flex-col justify-between gap-4 rounded-2xl border border-cocoa/14 bg-ivory p-4 sm:p-5"
                key={item.id}
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[0.625rem] font-semibold uppercase tracking-[0.12em] ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                    <span className="rounded-full bg-cream px-2.5 py-0.5 font-mono text-[0.6875rem] font-medium text-espresso">
                      {item.metricLabel}
                    </span>
                  </div>

                  <h3 className="mt-3 font-[family-name:var(--font-display)] text-lg leading-snug text-espresso">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted">{item.reason}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-cocoa/10 pt-3">
                  <button
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-espresso px-4 py-2 text-xs font-medium text-ivory transition-colors hover:bg-cocoa"
                    onClick={() => onNavigateTab(item.targetTab, item.targetOrderCode)}
                    type="button"
                  >
                    {item.actionLabel}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>

                  {item.whatsappUrl ? (
                    <a
                      className="inline-flex items-center gap-1.5 rounded-full border border-emerald-800/30 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-950 transition-colors hover:bg-emerald-100"
                      href={item.whatsappUrl}
                      rel="noreferrer"
                      target="_blank"
                    >
                      {item.whatsappLabel ?? "Template WhatsApp"}
                    </a>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
