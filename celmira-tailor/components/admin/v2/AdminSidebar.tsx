"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  CalendarDays,
  ChevronDown,
  Layers,
  LayoutDashboard,
  LogOut,
  MessageCircle,
  PanelsTopLeft,
  Receipt,
  Settings,
  ShoppingBag,
  Sliders,
  User,
  X,
} from "lucide-react";

export const ADMIN_NAV_ITEMS = [
  { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/pesanan", label: "Pesanan", icon: ShoppingBag },
  { href: "/admin/keuangan", label: "Invoice & Keuangan", icon: Receipt },
  { href: "/admin/kalender", label: "Kalender Pesanan", icon: CalendarDays },
  { href: "/admin/bahan", label: "Bahan", icon: Layers },
  { href: "/admin/chat", label: "Chat", icon: MessageCircle },
  { href: "/admin/konten-website", label: "Konten Website", icon: PanelsTopLeft },
] as const;

type AdminSidebarProps = {
  adminName?: string;
  adminEmail?: string;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onLogout: () => void;
};

export function AdminSidebar({
  adminName = "Admin Celmira",
  mobileOpen,
  onCloseMobile,
  onLogout,
}: AdminSidebarProps) {
  const pathname = usePathname();
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        setAccountMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const isNavActive = (href: string) => {
    if (href === "/admin/dashboard" && pathname === "/admin") return true;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-ivory text-espresso">
      {/* A. Brand Identity */}
      <div>
        <div className="flex items-center justify-between border-b border-cocoa/12 px-5 py-5">
          <Link
            className="flex items-center gap-3"
            href="/admin/dashboard"
            onClick={onCloseMobile}
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-espresso font-[family-name:var(--font-display)] text-lg font-semibold text-ivory">
              C
            </span>
            <div className="min-w-0">
              <p className="font-[family-name:var(--font-display)] text-base font-semibold tracking-[0.12em] text-espresso">
                CELMIRA
              </p>
              <p className="text-[0.6875rem] text-muted">Admin Dashboard</p>
            </div>
          </Link>
          <button
            aria-label="Tutup menu sidebar"
            className="rounded-lg p-1.5 text-muted hover:bg-cream hover:text-espresso lg:hidden"
            onClick={onCloseMobile}
            type="button"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* B. Menu Navigasi */}
        <nav aria-label="Navigasi utama admin" className="space-y-1 px-3 py-4">
          {ADMIN_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isNavActive(item.href);
            return (
              <Link
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                  active
                    ? "bg-espresso text-ivory shadow-xs"
                    : "text-espresso/80 hover:bg-cream hover:text-espresso"
                }`}
                href={item.href}
                key={item.href}
                onClick={onCloseMobile}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* C. Admin Account */}
      <div className="relative border-t border-cocoa/12 p-3" ref={accountRef}>
        {accountMenuOpen ? (
          <div className="absolute bottom-full left-3 right-3 z-30 mb-2 overflow-hidden rounded-2xl border border-cocoa/20 bg-ivory py-1.5 shadow-lg">
            <button
              className="flex w-full cursor-pointer items-center gap-2.5 px-3.5 py-2 text-left text-xs text-espresso hover:bg-cream"
              onClick={() => setAccountMenuOpen(false)}
              type="button"
            >
              <User className="h-3.5 w-3.5 text-cocoa" />
              <span>Profil Saya</span>
            </button>
            <button
              className="flex w-full cursor-pointer items-center gap-2.5 px-3.5 py-2 text-left text-xs text-espresso hover:bg-cream"
              onClick={() => setAccountMenuOpen(false)}
              type="button"
            >
              <Settings className="h-3.5 w-3.5 text-cocoa" />
              <span>Pengaturan Akun</span>
            </button>
            <button
              className="flex w-full cursor-pointer items-center gap-2.5 px-3.5 py-2 text-left text-xs text-espresso hover:bg-cream"
              onClick={() => setAccountMenuOpen(false)}
              type="button"
            >
              <Sliders className="h-3.5 w-3.5 text-cocoa" />
              <span>Pengaturan Sistem</span>
            </button>
            <div className="my-1 border-t border-cocoa/12" />
            <button
              className="flex w-full cursor-pointer items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-red-700 hover:bg-red-50"
              onClick={() => {
                setAccountMenuOpen(false);
                onLogout();
              }}
              type="button"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Logout</span>
            </button>
          </div>
        ) : null}

        <button
          aria-expanded={accountMenuOpen}
          className="flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-cream"
          onClick={() => setAccountMenuOpen((prev) => !prev)}
          type="button"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-cocoa/15 text-xs font-semibold text-espresso">
              AC
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-espresso">{adminName}</p>
              <p className="truncate text-[0.6875rem] text-muted">Administrator</p>
            </div>
          </div>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-muted transition-transform ${
              accountMenuOpen ? "rotate-180" : ""
            }`}
          />
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop permanent sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-cocoa/15 lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile / Tablet drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            aria-hidden="true"
            className="fixed inset-0 bg-espresso/40 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 h-full w-64 border-r border-cocoa/15 bg-ivory shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      ) : null}
    </>
  );
}
