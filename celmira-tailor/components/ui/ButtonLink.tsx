import Link from "next/link";
import type { ReactNode } from "react";

type Variant = "solid" | "outline" | "quiet" | "solid-inverse" | "outline-inverse";

const base =
  "group inline-flex items-center justify-center gap-2.5 rounded-full px-7 py-3.5 text-[0.8125rem] font-medium tracking-[0.12em] uppercase transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 active:scale-[0.99] motion-reduce:transition-none motion-reduce:hover:translate-y-0 disabled:pointer-events-none disabled:opacity-50";

const variants: Record<Variant, string> = {
  solid:
    "bg-cocoa text-white hover:bg-espresso focus-visible:bg-espresso shadow-[0_12px_30px_-18px_rgba(92,58,46,0.55)] hover:shadow-[0_14px_32px_-12px_rgba(92,58,46,0.65)]",
  outline:
    "border border-cocoa/30 text-espresso hover:border-cocoa hover:bg-cream/70 focus-visible:bg-cream/70",
  "solid-inverse":
    "bg-ivory text-espresso hover:bg-blush focus-visible:bg-blush active:bg-rose/80 shadow-[0_12px_30px_-18px_rgba(0,0,0,0.45)]",
  "outline-inverse":
    "border border-ivory/45 bg-transparent text-ivory hover:border-ivory hover:bg-ivory/15 focus-visible:bg-ivory/15 active:bg-ivory/25",
  quiet: "text-espresso hover:text-cocoa px-0 py-0 normal-case tracking-normal",
};

export function buttonClass(variant: Variant = "solid", className = "") {
  return `${base} ${variants[variant]} ${className}`.replace(/\s+/g, " ").trim();
}

type ButtonLinkProps = {
  href: string;
  children: ReactNode;
  variant?: Variant;
  className?: string;
};

export function ButtonLink({ href, children, variant = "solid", className }: ButtonLinkProps) {
  return (
    <Link href={href} className={buttonClass(variant, className)}>
      {children}
    </Link>
  );
}
