"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type RefObject } from "react";
import { SiteNavMenu } from "@/components/layout/SiteNavMenu";
import { CloseIcon } from "@/components/ui/icons";
import { site } from "@/lib/site";

type MobileNavigationProps = {
  isOpen: boolean;
  onClose: () => void;
  returnFocusRef?: RefObject<HTMLButtonElement | null>;
};

export function MobileNavigation({ isOpen, onClose, returnFocusRef }: MobileNavigationProps) {
  const pathname = usePathname();
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    onClose();
  }, [pathname, onClose]);

  useEffect(() => {
    if (isOpen) {
      wasOpenRef.current = true;
      const prevBodyOverflow = document.body.style.overflow;
      const prevHtmlOverflow = document.documentElement.style.overflow;
      document.body.style.overflow = "hidden";
      document.documentElement.style.overflow = "hidden";

      const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === "Escape") onClose();
      };
      window.addEventListener("keydown", onKeyDown);

      const focusTimer = window.setTimeout(() => {
        closeButtonRef.current?.focus();
      }, 40);

      return () => {
        window.clearTimeout(focusTimer);
        document.body.style.overflow = prevBodyOverflow;
        document.documentElement.style.overflow = prevHtmlOverflow;
        window.removeEventListener("keydown", onKeyDown);
      };
    }

    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      returnFocusRef?.current?.focus();
    }
  }, [isOpen, onClose, returnFocusRef]);

  return (
    <div
      aria-hidden={!isOpen}
      className={`no-print fixed inset-0 z-50 lg:hidden ${
        isOpen ? "pointer-events-auto" : "pointer-events-none"
      }`}
      id="mobile-navigation"
      inert={!isOpen}
    >
      {/* Overlay gelap */}
      <div
        aria-hidden="true"
        className={`absolute inset-0 bg-black/30 backdrop-blur-sm transition-opacity duration-300 motion-reduce:transition-none ${
          isOpen ? "opacity-100" : "opacity-0"
        }`}
        onClick={onClose}
      />

      {/* Drawer slide dari kanan (bukan full-screen, maks. 320px / 84vw) */}
      <div
        aria-label="Menu navigasi"
        aria-modal="true"
        className={`absolute inset-y-0 right-0 flex w-[min(320px,84vw)] flex-col bg-ivory shadow-2xl transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
        role="dialog"
      >
        <div className="flex items-center justify-between border-b border-sand bg-white px-4 py-3.5 pt-[max(0.875rem,env(safe-area-inset-top))]">
          <Link
            aria-label={`${site.name} — beranda`}
            className="flex shrink-0 items-center gap-2.5"
            href="/"
            onClick={onClose}
          >
            <Image
              alt="Celmira Boutique"
              className="h-9 w-auto"
              height={533}
              src="/images/logo.png"
              width={1600}
            />
            <span className="border-l border-cocoa/20 pl-2.5 text-[0.5625rem] font-medium uppercase leading-[1.45] tracking-[0.22em] text-muted">
              Tailor
              <br />
              Atelier
            </span>
          </Link>
          <button
            aria-label="Tutup menu navigasi"
            className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-ink transition-colors hover:bg-cream"
            onClick={onClose}
            ref={closeButtonRef}
            type="button"
          >
            <CloseIcon />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <SiteNavMenu idPrefix="mobile-nav" onNavigate={onClose} />
        </div>
      </div>
    </div>
  );
}
