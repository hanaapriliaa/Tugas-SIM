"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NavIcon } from "@/components/layout/NavIcon";
import { ChatIcon, PinIcon } from "@/components/ui/icons";
import { navigation, site, studioNavigation } from "@/lib/site";

export function DesktopSidebar() {
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    if (href.startsWith("/#")) return false;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  // Hindari duplikasi tautan Lacak Pesanan di bagian Studio karena sudah ada pada menu utama
  const studioQuickLinks = studioNavigation.filter((item) => item.href !== "/track");

  return (
    <aside
      aria-label="Sidebar navigasi Celmira Tailor"
      className="no-print hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-[260px] lg:shrink-0 lg:flex-col lg:border-r lg:border-cocoa/12 lg:bg-cream/45"
    >
      {/* Brand / Logo */}
      <div className="border-b border-cocoa/10 px-6 py-6">
        <Link
          aria-label={`${site.name} — beranda`}
          className="flex items-center gap-3"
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
          <span className="border-l border-cocoa/20 pl-3 text-[0.5625rem] font-medium uppercase leading-[1.45] tracking-[0.22em] text-muted">
            Tailor
            <br />
            Atelier
          </span>
        </Link>
      </div>

      {/* Daftar Menu Vertikal */}
      <nav aria-label="Navigasi utama" className="flex-1 overflow-y-auto px-4 py-5">
        <ul className="space-y-1">
          {navigation.map((item) => {
            const active = isActive(item.href);
            return (
              <li key={item.href}>
                <Link
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[0.8125rem] font-medium tracking-[0.02em] transition-colors duration-200 ${
                    active
                      ? "bg-espresso text-ivory shadow-xs"
                      : "text-muted hover:bg-ivory/80 hover:text-espresso"
                  }`}
                  href={item.href}
                >
                  <NavIcon
                    className={`h-4 w-4 shrink-0 ${active ? "text-blush" : "text-cocoa/75"}`}
                    kind={item.icon}
                  />
                  <span className="truncate">{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="mt-6 border-t border-cocoa/10 pt-5">
          <p className="px-3.5 text-[0.625rem] font-semibold uppercase tracking-[0.22em] text-muted">
            Studio &amp; Konsultasi
          </p>
          <ul className="mt-2 space-y-1">
            {studioQuickLinks.map((item) => {
              const active = isActive(item.href);
              return (
                <li key={item.href}>
                  <Link
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-3 rounded-xl px-3.5 py-2 text-xs font-medium transition-colors duration-200 ${
                      active
                        ? "bg-espresso text-ivory"
                        : "text-muted hover:bg-ivory/80 hover:text-espresso"
                    }`}
                    href={item.href}
                  >
                    <NavIcon
                      className={`h-3.5 w-3.5 shrink-0 ${active ? "text-blush" : "text-cocoa/70"}`}
                      kind={item.icon}
                    />
                    <span className="truncate">{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </nav>

      {/* Aksi Utama & Info Lokasi Singkat */}
      <div className="border-t border-cocoa/10 bg-ivory/65 px-4 py-4">
        <Link
          className="flex w-full items-center justify-center rounded-full bg-espresso px-5 py-3 text-[0.6875rem] font-medium uppercase tracking-[0.16em] text-ivory transition-colors duration-300 hover:bg-cocoa"
          href="/orders"
        >
          Mulai Pesanan
        </Link>
        <Link
          className="mt-2 flex w-full items-center justify-center gap-2 rounded-full border border-cocoa/25 bg-ivory px-4 py-2.5 text-[0.6875rem] font-medium uppercase tracking-[0.14em] text-espresso transition-colors duration-300 hover:border-espresso"
          href="/chat"
        >
          <ChatIcon className="h-3.5 w-3.5 text-cocoa" />
          Chat Atelier
        </Link>
        <p className="mt-3.5 flex items-start gap-2 px-1 text-[0.6875rem] leading-relaxed text-muted">
          <PinIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cocoa/80" />
          <span>{site.location.region}</span>
        </p>
      </div>
    </aside>
  );
}
