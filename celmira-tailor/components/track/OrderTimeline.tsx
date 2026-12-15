"use client";

import { useState } from "react";
import { ArrowRight, CheckIcon } from "@/components/ui/icons";
import { getProductionStageLabel, PRODUCTION_STAGE_ORDER } from "@/lib/order-journey";
import { formatDateTimeId } from "@/lib/order-tracking";
import type { ProductionStage, SubmittedOrder } from "@/lib/types/tailor";

type OrderTimelineProps = {
  order: SubmittedOrder;
};

export function OrderTimeline({ order }: OrderTimelineProps) {
  const [isOpen, setIsOpen] = useState(false);

  const currentIdx = PRODUCTION_STAGE_ORDER.indexOf(order.productionStage);

  const stageTimestampMap = new Map<ProductionStage, string>();
  for (const event of order.history) {
    if (event.productionStage && !stageTimestampMap.has(event.productionStage)) {
      stageTimestampMap.set(event.productionStage, event.timestamp);
    }
  }

  // Tampilkan tahap terbaru di atas (urutan terbalik dari PRODUCTION_STAGE_ORDER)
  const orderedStages = [...PRODUCTION_STAGE_ORDER].reverse();

  return (
    <div className="rounded-2xl border border-cocoa/12 bg-ivory/90">
      <button
        aria-controls={`order-timeline-${order.id}`}
        aria-expanded={isOpen}
        className="flex min-h-[44px] w-full items-center justify-between gap-3 px-4 py-3 text-left text-xs font-semibold text-espresso transition-colors hover:bg-cream/50 motion-reduce:transition-none"
        onClick={() => setIsOpen((prev) => !prev)}
        type="button"
      >
        <span>Lihat Rincian Status</span>
        <ArrowRight
          className={`h-4 w-4 shrink-0 text-cocoa transition-transform duration-200 motion-reduce:transition-none ${
            isOpen ? "rotate-90" : ""
          }`}
        />
      </button>

      {isOpen ? (
        <ol
          className="space-y-3 border-t border-cocoa/10 px-4 py-4"
          id={`order-timeline-${order.id}`}
        >
          {orderedStages.map((stage) => {
            const idx = PRODUCTION_STAGE_ORDER.indexOf(stage);
            const isCurrent = idx === currentIdx;
            const isPast = currentIdx >= 0 && idx < currentIdx;
            const timestamp = stageTimestampMap.get(stage);

            return (
              <li className="flex items-start gap-3 text-xs" key={stage}>
                <span
                  aria-hidden="true"
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                    isCurrent
                      ? "border-espresso bg-espresso text-ivory"
                      : isPast
                        ? "border-cocoa/35 bg-cream text-cocoa"
                        : "border-cocoa/15 bg-ivory text-muted/50"
                  }`}
                >
                  {isCurrent || isPast ? <CheckIcon className="h-3 w-3" /> : null}
                </span>
                <div className="min-w-0 flex-1">
                  <p
                    className={
                      isCurrent
                        ? "font-semibold text-espresso"
                        : isPast
                          ? "font-medium text-muted"
                          : "text-muted/60"
                    }
                  >
                    {getProductionStageLabel(stage)}
                  </p>
                  {(isCurrent || isPast) && timestamp ? (
                    <p className="mt-0.5 text-[0.6875rem] text-muted">
                      {formatDateTimeId(timestamp)}
                    </p>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ol>
      ) : null}
    </div>
  );
}
