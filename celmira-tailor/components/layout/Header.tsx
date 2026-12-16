"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { MobileNavigation } from "@/components/layout/MobileNavigation";
import { CustomerBackButton } from "@/components/ui/BackButton";
import { MenuIcon, UsersIcon } from "@/components/ui/icons";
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
    const onScroll = () => setIsScrolled(window.scrollY > 12);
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
        className={`no-print sticky top-0 z-40 border-b transition-colors duration-500 lg:hidden ${
          isScrolled
            ? "border-cocoa/10 bg-ivory/95 backdrop-blur-md"
            : "border-cocoa/8 bg-ivory/85 backdrop-blur-sm"
        }`}
      >
        <div className="shell flex h-16 items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <CustomerBackButton />
            <Link
              aria-label={`${site.name} — beranda`}
              className="flex shrink-0 items-center gap-2.5"
              href="/"
            >
              <Image
                alt="Celmira Boutique"
                className="h-8 w-auto"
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

          <div className="flex items-center gap-2">
            <Link
              aria-label="Akun Saya"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-cocoa/20 bg-ivory text-espresso transition-colors duration-300 hover:border-cocoa/50"
              href="/akun"
              title="Akun Saya"
            >
              <UsersIcon className="h-5 w-5" />
            </Link>

            <button
              aria-controls="mobile-navigation"
              aria-expanded={isMenuOpen}
              aria-label="Buka menu navigasi"
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-cocoa/20 bg-ivory text-espresso transition-colors duration-300 hover:border-cocoa/50"
              onClick={() => setIsMenuOpen(true)}
              ref={menuButtonRef}
              type="button"
            >
              <MenuIcon />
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
