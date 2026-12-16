"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { MobileNavigation } from "@/components/layout/MobileNavigation";
import { CustomerBackButton } from "@/components/ui/BackButton";
import { MenuIcon, UserIcon } from "@/components/ui/icons";
import { site } from "@/lib/site";

/**
 * Header ringkas khusus mobile & tablet (< lg).
 * Pada layar desktop (>= lg), navigasi menggunakan DesktopSidebar di sisi kiri.
 */
export function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleClose = useCallback(() => {
    setIsMenuOpen(false);
  }, []);

  return (
    <>
      <header
        className={`no-print sticky top-0 z-40 border-b transition-all duration-200 motion-reduce:transition-none lg:hidden ${
          isScrolled
            ? "border-cocoa/10 bg-ivory/95 shadow-[0_1px_8px_rgba(0,0,0,0.05)] backdrop-blur-md"
            : "border-cocoa/8 bg-ivory/85 backdrop-blur-sm"
        }`}
      >
        <div
          className={`shell flex items-center justify-between gap-3 transition-all duration-200 motion-reduce:transition-none ${
            isScrolled ? "h-14" : "h-20"
          }`}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <CustomerBackButton />
            <Link
              aria-label={`${site.name} — beranda`}
              className="flex shrink-0 items-center gap-2.5"
              href="/"
            >
              <Image
                alt="Celmira Boutique"
                className={`w-auto transition-all duration-200 motion-reduce:transition-none ${
                  isScrolled ? "h-8 sm:h-9" : "h-11 sm:h-12"
                }`}
                height={533}
                priority
                src="/images/logo.png"
                width={1600}
              />
              <span className="hidden border-l border-cocoa/20 pl-2.5 text-[0.5625rem] font-medium uppercase leading-[1.45] tracking-[0.22em] text-muted sm:block">
                Tailor
                <br />
                Atelier
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <Link
              aria-label="Akun Saya"
              className={`inline-flex items-center justify-center rounded-full text-espresso transition-all duration-200 hover:bg-cream motion-reduce:transition-none ${
                isScrolled ? "h-10 w-10" : "h-11 w-11"
              }`}
              href="/akun"
              title="Akun Saya"
            >
              <UserIcon className="h-[19px] w-[19px]" />
            </Link>

            <button
              aria-controls="mobile-navigation"
              aria-expanded={isMenuOpen}
              aria-label="Buka menu navigasi"
              className={`inline-flex cursor-pointer items-center justify-center rounded-full text-espresso transition-all duration-200 hover:bg-cream motion-reduce:transition-none ${
                isScrolled ? "h-10 w-10" : "h-11 w-11"
              }`}
              onClick={() => setIsMenuOpen(true)}
              ref={menuButtonRef}
              type="button"
            >
              <MenuIcon className="h-[18px] w-[18px]" />
            </button>
          </div>
        </div>
      </header>

      <MobileNavigation
        isOpen={isMenuOpen}
        onClose={handleClose}
        returnFocusRef={menuButtonRef}
      />
    </>
  );
}
