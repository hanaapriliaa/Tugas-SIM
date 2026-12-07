import type { NavIconKey } from "@/lib/site";

type NavIconProps = {
  kind: NavIconKey;
  className?: string;
};

/**
 * Ikon ringan bersama untuk sidebar desktop dan drawer mobile agar konsisten.
 */
export function NavIcon({ kind, className = "h-4 w-4 shrink-0" }: NavIconProps) {
  const baseProps = {
    "aria-hidden": true as const,
    className,
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.5,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    viewBox: "0 0 24 24",
  };

  switch (kind) {
    case "home":
      return (
        <svg {...baseProps}>
          <path d="M3 10.5 12 3l9 7.5" />
          <path d="M5.5 9.5V20h13V9.5" />
        </svg>
      );
    case "services":
      return (
        <svg {...baseProps}>
          <path d="M12 3 3.5 7.5 12 12l8.5-4.5L12 3Z" />
          <path d="m3.5 12 8.5 4.5 8.5-4.5" />
          <path d="m3.5 16.5 8.5 4.5 8.5-4.5" />
        </svg>
      );
    case "catalog":
      return (
        <svg {...baseProps}>
          <rect x="4" y="4" width="6.5" height="6.5" rx="1.2" />
          <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.2" />
          <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.2" />
          <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.2" />
        </svg>
      );
    case "steps":
      return (
        <svg {...baseProps}>
          <path d="M9 6h11" />
          <path d="M9 12h11" />
          <path d="M9 18h11" />
          <circle cx="5" cy="6" r="1.2" fill="currentColor" />
          <circle cx="5" cy="12" r="1.2" fill="currentColor" />
          <circle cx="5" cy="18" r="1.2" fill="currentColor" />
        </svg>
      );
    case "track":
      return (
        <svg {...baseProps}>
          <circle cx="11" cy="11" r="6.5" />
          <path d="m16 16 4.5 4.5" />
        </svg>
      );
    case "about":
      return (
        <svg {...baseProps}>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M12 11v5" />
          <circle cx="12" cy="8" r="0.8" fill="currentColor" />
        </svg>
      );
    case "contact":
      return (
        <svg {...baseProps}>
          <path d="M12 21s-6.5-5.3-6.5-10.5a6.5 6.5 0 1 1 13 0C18.5 15.7 12 21 12 21Z" />
          <circle cx="12" cy="10.5" r="2.2" />
        </svg>
      );
    case "design":
      return (
        <svg {...baseProps}>
          <path d="m4 20 4.5-1.2L19 8.3 15.7 5 5.2 15.5 4 20Z" />
          <path d="m13.5 7.2 3.3 3.3" />
        </svg>
      );
    case "measure":
      return (
        <svg {...baseProps}>
          <path d="M4 15.5 15.5 4 20 8.5 8.5 20 4 15.5Z" />
          <path d="m8 11.5 2 2" />
          <path d="m11 8.5 2 2" />
          <path d="m14 5.5 2 2" />
        </svg>
      );
    case "chat":
      return (
        <svg {...baseProps}>
          <path d="M5 6.5h14a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 19 17.5H9.5L5 20.5v-3H5A1.5 1.5 0 0 1 3.5 16V8A1.5 1.5 0 0 1 5 6.5Z" />
        </svg>
      );
  }
}
