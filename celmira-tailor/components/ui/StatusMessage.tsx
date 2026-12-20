import type { ReactNode } from "react";

export type StatusMessageVariant = "error" | "success" | "warning" | "info";

type StatusMessageProps = {
  variant: StatusMessageVariant;
  title?: string;
  children: ReactNode;
  className?: string;
  id?: string;
};

const VARIANT_CLASSES: Record<StatusMessageVariant, string> = {
  error:
    "border-status-error-border bg-status-error-bg text-status-error-text",
  success:
    "border-status-success-border bg-status-success-bg text-status-success-text",
  warning:
    "border-status-warning-border bg-status-warning-bg text-status-warning-text",
  info: "border-status-info-border bg-status-info-bg text-status-info-text",
};

function StatusVariantIcon({ variant }: { variant: StatusMessageVariant }) {
  const base = {
    "aria-hidden": true as const,
    className: "mt-0.5 h-4 w-4 shrink-0",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    viewBox: "0 0 24 24",
  };

  switch (variant) {
    case "error":
      return (
        <svg {...base}>
          <circle cx="12" cy="12" r="9" />
          <path d="m15 9-6 6" />
          <path d="m9 9 6 6" />
        </svg>
      );
    case "success":
      return (
        <svg {...base}>
          <circle cx="12" cy="12" r="9" />
          <path d="m8.5 12.5 2.5 2.5 4.5-5" />
        </svg>
      );
    case "warning":
      return (
        <svg {...base}>
          <path d="M10.3 3.9 2.6 17.5A1.8 1.8 0 0 0 4.2 20h15.6a1.8 1.8 0 0 0 1.6-2.5L13.7 3.9a1.8 1.8 0 0 0-3.4 0Z" />
          <path d="M12 9v4" />
          <circle cx="12" cy="16.5" r="0.6" fill="currentColor" />
        </svg>
      );
    case "info":
      return (
        <svg {...base}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v5" />
          <circle cx="12" cy="8" r="0.7" fill="currentColor" />
        </svg>
      );
  }
}

/**
 * Komponen pesan status semantik reusable (error, success, warning, info).
 * Selalu menampilkan ikon pendukung & atribut ARIA yang tepat.
 */
export function StatusMessage({
  variant,
  title,
  children,
  className = "",
  id,
}: StatusMessageProps) {
  const isAlert = variant === "error";
  return (
    <div
      aria-live={isAlert ? "assertive" : "polite"}
      className={`flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-xs leading-relaxed ${VARIANT_CLASSES[variant]} ${className}`}
      id={id}
      role={isAlert ? "alert" : "status"}
    >
      <StatusVariantIcon variant={variant} />
      <div className="min-w-0 flex-1">
        {title ? <p className="font-semibold">{title}</p> : null}
        <div className={title ? "mt-0.5" : "font-medium"}>{children}</div>
      </div>
    </div>
  );
}

/**
 * Pesan error inline ringkas di bawah field form, terhubung lewat `id` -> `aria-describedby`.
 */
export function FieldErrorMessage({
  id,
  message,
  className = "",
}: {
  id?: string;
  message?: string | null;
  className?: string;
}) {
  if (!message) return null;
  return (
    <p
      className={`mt-1.5 flex items-center gap-1.5 text-xs font-medium text-status-error-text ${className}`}
      id={id}
      role="alert"
    >
      <StatusVariantIcon variant="error" />
      <span>{message}</span>
    </p>
  );
}
