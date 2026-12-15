"use client";

import { useState } from "react";
import {
  CheckIcon,
  ClockIcon,
  FileTextIcon,
  ReceiptIcon,
  SlidersIcon,
  TruckIcon,
} from "@/components/ui/icons";
import {
  CUSTOMER_JOURNEY_STAGES,
  getOrderJourney,
  type CustomerJourneyKey,
} from "@/lib/order-journey";
import { getStepperDynamicInfo } from "@/lib/order-status-presentation";
import type { SubmittedOrder } from "@/lib/types/tailor";

type OrderJourneyStepperProps = {
  order: SubmittedOrder;
};

function StageStepIcon({
  stageKey,
  className = "h-3.5 w-3.5",
}: {
  stageKey: CustomerJourneyKey;
  className?: string;
}) {
  switch (stageKey) {
    case "pengajuan":
      return <FileTextIcon className={className} />;
    case "konfirmasi":
      return <ClockIcon className={className} />;
    case "pembayaran":
      return <ReceiptIcon className={className} />;
    case "proses":
      return <SlidersIcon className={className} />;
    case "pengiriman":
      return <TruckIcon className={className} />;
    case "selesai":
      return <CheckIcon className={className} />;
  }
}

const STEP_SHORT_LABELS: Partial<Record<CustomerJourneyKey, string>> = {
  pengajuan: "Pengajuan",
  konfirmasi: "Penawaran",
  pembayaran: "Pembayaran",
  proses: "Proses",
  pengiriman: "Pengiriman",
  selesai: "Selesai",
};

/**
 * Stepper enam langkah (non-interaktif) sebagai satu-satunya penunjuk status
 * di permukaan kartu, diikuti 1 baris info dinamis sesuai langkah aktif.
 */
export function OrderJourneyStepper({ order }: OrderJourneyStepperProps) {
  const [copiedResi, setCopiedResi] = useState(false);
  const journey = getOrderJourney(order);
  const isCompleted = order.status === "selesai";
  const dynamicInfo = getStepperDynamicInfo(order);

  if (journey.isCancelled) {
    return null;
  }

  async function handleCopyResi(resi: string) {
    try {
      await navigator.clipboard.writeText(resi);
      setCopiedResi(true);
      setTimeout(() => setCopiedResi(false), 1800);
    } catch {
      // Abaikan jika clipboard tidak tersedia
    }
  }

  return (
    <div className="mt-4">
      <ol className="grid grid-cols-6 items-start gap-1">
        {CUSTOMER_JOURNEY_STAGES.map((stage, index) => {
          const isReached =
            isCompleted || (journey.stage !== null && stage.stage < journey.stage);
          const isActive = !isCompleted && journey.stage === stage.stage;
          const isLast = index === CUSTOMER_JOURNEY_STAGES.length - 1;
          const label = STEP_SHORT_LABELS[stage.key];

          return (
            <li
              aria-current={isActive ? "step" : undefined}
              className="relative flex flex-col items-center text-center"
              key={stage.stage}
            >
              {!isLast ? (
                <span
                  aria-hidden="true"
                  className={`absolute left-1/2 top-4 h-0.5 w-full ${
                    isReached ? "bg-espresso" : "bg-cocoa/15"
                  }`}
                />
              ) : null}

              <span
                className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full border transition-colors motion-reduce:transition-none sm:h-9 sm:w-9 ${
                  isReached
                    ? "border-espresso bg-espresso text-ivory"
                    : isActive
                      ? "border-espresso bg-blush/50 text-espresso ring-4 ring-blush/30"
                      : "border-cocoa/20 bg-cream/60 text-muted/65"
                }`}
              >
                {isReached ? (
                  <CheckIcon className="h-3.5 w-3.5" />
                ) : (
                  <StageStepIcon className="h-3.5 w-3.5" stageKey={stage.key} />
                )}
              </span>

              <span
                className={`mt-1.5 px-0.5 text-[0.5625rem] leading-tight sm:text-[0.6875rem] ${
                  isActive
                    ? "font-bold text-espresso"
                    : isReached
                      ? "font-medium text-espresso"
                      : "font-normal text-muted/70"
                }`}
              >
                {label}
              </span>
            </li>
          );
        })}
      </ol>

      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-cocoa/10 bg-cream/45 px-3 py-2 text-xs text-espresso">
        <p className="min-w-0 font-medium">{dynamicInfo.text}</p>

        {dynamicInfo.countdown ? (
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[0.6875rem] font-semibold ${
              dynamicInfo.countdown.expired
                ? "border-status-error-border bg-status-error-bg text-status-error-text"
                : "border-status-warning-border bg-status-warning-bg text-status-warning-text"
            }`}
          >
            <ClockIcon className="h-3 w-3" />
            {dynamicInfo.countdown.text}
          </span>
        ) : null}

        {dynamicInfo.trackingNumber ? (
          <div className="flex items-center gap-1.5">
            <span className="font-mono text-[0.6875rem] text-cocoa">
              {dynamicInfo.courier ? `${dynamicInfo.courier} · ` : ""}
              {dynamicInfo.trackingNumber}
            </span>
            <button
              aria-label="Salin nomor resi"
              className="rounded-full border border-cocoa/20 bg-ivory px-2 py-0.5 text-[0.6875rem] font-medium text-espresso hover:border-espresso"
              onClick={() => void handleCopyResi(dynamicInfo.trackingNumber!)}
              type="button"
            >
              {copiedResi ? "Disalin" : "Salin"}
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
