"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type RefObject } from "react";
import { NavIcon } from "@/components/layout/NavIcon";
import { ArrowRight, CloseIcon, PinIcon } from "@/components/ui/icons";
import { legalNavigation, navigation, site, studioNavigation } from "@/lib/site";

type MobileNavigationProps = {
  isOpen: boolean;
  onClose: () => void;
  returnFocusRef?: RefObject<HTMLButtonElement | null>;
};

export function MobileNavigation({ isOpen, onClose, returnFocusRef }: MobileNavigationProps) {
  const pathname = usePathname();
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const wasOpenRef = useRef(false);

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    if (href.startsWith("/#")) return false;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  useEffect(() => {
    onClose();
  }, [pathname, onClose]);

  useEffect(() => {
    if (isOpen) {
      wasOpenRef.current = true;
      const previousOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";

      const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === "Escape") onClose();
      };
      window.addEventListener("keydown", onKeyDown);

      // Pindahkan fokus ke tombol tutup saat drawer terbuka untuk aksesibilitas keyboard
      const focusTimer = window.setTimeout(() => {
        closeButtonRef.current?.focus();
      }, 40);

      return () => {
        window.clearTimeout(focusTimer);
        document.body.style.overflow = previousOverflow;
        window.removeEventListener("keydown", onKeyDown);
      };
    }

    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      returnFocusRef?.current?.focus();
    }
  }, [isOpen, onClose, returnFocusRef]);

  const studioQuickLinks = studioNavigation.filter((item) => item.href !== "/track");

  return (
    <div
      aria-hidden={!isOpen}
      className={`no-print fixed inset-0 z-50 lg:hidden ${isOpen ? "pointer-events-auto" : "pointer-events-none"}`}
      id="mobile-navigation"
      inert={!isOpen}
    >
      {/* Overlay gelap */}
      <div
        aria-hidden="true"
        className={`absolute inset-0 bg-espresso/45 backdrop-blur-[2px] transition-opacity duration-300 ${
          isOpen ? "opacity-100" : "opacity-0"
        }`}
        onClick={onClose}
      />

      {/* Drawer slide dari kanan (maks. 320px) */}
      <div
        aria-label="Menu navigasi"
        aria-modal="true"
        className={`absolute inset-y-0 right-0 flex w-full max-w-[320px] flex-col bg-ivory shadow-2xl transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
        role="dialog"
      >
        <div className="flex items-center justify-between border-b border-cocoa/10 px-5 py-4 pt-[max(1rem,env(safe-area-inset-top))]">
          <span className="text-[0.625rem] font-semibold uppercase tracking-[0.24em] text-muted">
            Menu Navigasi
          </span>
          <button
            aria-label="Tutup menu navigasi"
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-cocoa/20 text-espresso transition-colors hover:border-espresso"
            onClick={onClose}
            ref={closeButtonRef}
            type="button"
          >
            <CloseIcon />
          </button>
        </div>

        <nav aria-label="Navigasi mobile" className="flex flex-1 flex-col overflow-y-auto px-4 py-5">
          <ul className="space-y-1">
            {navigation.map((item) => {
              const active = isActive(item.href);
              return (
                <li key={item.href}>
                  <Link
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition-colors ${
                      active
                        ? "bg-espresso text-ivory"
                        : "text-espresso hover:bg-cream/75"
                    }`}
                    href={item.href}
                    onClick={onClose}
                  >
                    <NavIcon
                      className={`h-4 w-4 shrink-0 ${active ? "text-blush" : "text-cocoa/80"}`}
                      kind={item.icon}
                    />
                    <span>{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>

          <p className="mt-6 px-3.5 text-[0.625rem] font-semibold uppercase tracking-[0.24em] text-muted">
            Studio &amp; Konsultasi
          </p>
          <ul className="mt-2 space-y-1">
            {studioQuickLinks.map((item) => {
              const active = isActive(item.href);
              return (
                <li key={item.href}>
                  <Link
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm transition-colors ${
                      active
                        ? "bg-espresso text-ivory"
                        : "text-muted hover:bg-cream/65 hover:text-espresso"
                    }`}
                    href={item.href}
                    onClick={onClose}
                  >
                    <span className="flex items-center gap-3">
                      <NavIcon
                        className={`h-4 w-4 shrink-0 ${active ? "text-blush" : "text-cocoa/75"}`}
                        kind={item.icon}
                      />
                      {item.label}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </li>
              );
            })}
          </ul>

          <p className="mt-6 px-3.5 text-[0.625rem] font-semibold uppercase tracking-[0.24em] text-muted">
            Kebijakan
          </p>
          <div className="mt-2 flex flex-col px-2">
            {legalNavigation.map((item) => (
              <Link
                className="flex items-center justify-between border-b border-cocoa/10 px-1.5 py-2.5 text-xs text-muted transition-colors hover:text-espresso"
                href={item.href}
                key={item.href}
                onClick={onClose}
              >
                {item.label}
                <ArrowRight className="h-3 w-3" />
              </Link>
            ))}
          </div>
        </nav>

        <div className="border-t border-cocoa/10 bg-cream/35 px-5 py-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <Link
            className="flex w-full items-center justify-center rounded-full bg-espresso px-6 py-3.5 text-[0.6875rem] font-medium uppercase tracking-[0.16em] text-ivory transition-colors hover:bg-cocoa"
            href="/orders"
            onClick={onClose}
          >
            Mulai Pesanan
          </Link>
          <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-muted">
            <PinIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cocoa" />
            <span>
              {site.location.address[0]}, {site.location.address[1]}
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}
