"use client";

import { useState } from "react";
import {
  AlertCircleIcon,
  CheckIcon,
  ClockIcon,
  ReceiptIcon,
  SlidersIcon,
  TruckIcon,
} from "@/components/ui/icons";
import {
  formatDpCountdown,
  getOrderStatusPresentation,
  type StatusIconKey,
  type StatusPresentationTone,
} from "@/lib/order-status-presentation";
import type { OrderStatus } from "@/lib/types/tailor";

type OrderStatusBadgeProps = {
  orderCode: string;
  status: OrderStatus;
  dpDueAt?: string | null;
};

const TONE_CLASSES: Record<StatusPresentationTone, string> = {
  info: "border-status-info-border bg-status-info-bg text-status-info-text",
  warning: "border-status-warning-border bg-status-warning-bg text-status-warning-text",
  success: "border-status-success-border bg-status-success-bg text-status-success-text",
  danger: "border-status-error-border bg-status-error-bg text-status-error-text",
};

function StatusIcon({ icon, className }: { icon: StatusIconKey; className?: string }) {
  switch (icon) {
    case "clock":
      return <ClockIcon className={className} />;
    case "receipt":
      return <ReceiptIcon className={className} />;
    case "sliders":
      return <SlidersIcon className={className} />;
    case "truck":
      return <TruckIcon className={className} />;
    case "check":
      return <CheckIcon className={className} />;
    case "alert":
      return <AlertCircleIcon className={className} />;
  }
}

export function OrderStatusBadge({
  orderCode,
  status,
  dpDueAt,
}: OrderStatusBadgeProps) {
  const [showDpInfo, setShowDpInfo] = useState(false);
  const presentation = getOrderStatusPresentation(status);
  const showCountdown =
    status === "menunggu_dp" || status === "perlu_tinjauan_admin";
  const countdown = showCountdown ? formatDpCountdown(dpDueAt) : null;

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-xs font-semibold tracking-[0.08em] text-cocoa">
          {orderCode}
        </span>

        {countdown ? (
          <div className="flex items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[0.6875rem] font-semibold ${
                countdown.expired
                  ? "border-status-error-border bg-status-error-bg text-status-error-text"
                  : "border-status-warning-border bg-status-warning-bg text-status-warning-text"
              }`}
            >
              <ClockIcon className="h-3 w-3" />
              {countdown.text}
            </span>
            <button
              aria-expanded={showDpInfo}
              aria-label="Info batas waktu DP 24 jam"
              className="inline-flex min-h-[28px] items-center rounded-full border border-cocoa/20 px-2 py-0.5 text-[0.6875rem] font-medium text-cocoa hover:border-espresso hover:text-espresso"
              onClick={() => setShowDpInfo((prev) => !prev)}
              type="button"
            >
              Info
            </button>
          </div>
        ) : null}
      </div>

      {showDpInfo && countdown ? (
        <p className="rounded-xl border border-cocoa/15 bg-cream/60 px-3 py-2 text-xs text-espresso">
          DP 50% wajib dibayar dan diunggah dalam 24 jam setelah penawaran disetujui.
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-2.5">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
            TONE_CLASSES[presentation.tone]
          }`}
        >
          <StatusIcon className="h-3.5 w-3.5 shrink-0" icon={presentation.icon} />
          <span>{presentation.label}</span>
        </span>
        <p className="text-sm font-medium text-espresso">
          {presentation.shortDescription}
        </p>
      </div>
    </div>
  );
}
