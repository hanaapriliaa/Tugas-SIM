import type { StatusTone } from "@/lib/order-tracking";

type StatusBadgeProps = {
  label: string;
  tone?: StatusTone;
  className?: string;
};

const TONE_CLASSES: Record<StatusTone, string> = {
  neutral: "border-cocoa/20 bg-cream/80 text-cocoa",
  info: "border-status-info-border bg-status-info-bg text-status-info-text",
  warning: "border-status-warning-border bg-status-warning-bg text-status-warning-text",
  success: "border-status-success-border bg-status-success-bg text-status-success-text",
  danger: "border-status-error-border bg-status-error-bg text-status-error-text",
};

export function StatusBadge({ label, tone = "neutral", className = "" }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 text-[0.6875rem] font-medium tracking-[0.06em] ${TONE_CLASSES[tone]} ${className}`}
    >
      {label}
    </span>
  );
}
