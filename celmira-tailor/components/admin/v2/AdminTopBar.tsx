"use client";

import { Bell, Menu, Search } from "lucide-react";

type AdminTopBarProps = {
  title: string;
  breadcrumb: string;
  adminName?: string;
  onOpenMobileSidebar: () => void;
};

export function AdminTopBar({
  title,
  breadcrumb,
  adminName = "Admin Celmira",
  onOpenMobileSidebar,
}: AdminTopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-cocoa/12 bg-ivory/95 px-4 py-3.5 backdrop-blur-md sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            aria-label="Buka menu navigasi"
            className="rounded-xl border border-cocoa/20 bg-cream/50 p-2 text-espresso hover:bg-cream lg:hidden"
            onClick={onOpenMobileSidebar}
            type="button"
          >
            <Menu className="h-4 w-4" />
          </button>
          <div>
            <p className="text-[0.6875rem] font-medium uppercase tracking-[0.14em] text-cocoa">
              {breadcrumb}
            </p>
            <h1 className="font-[family-name:var(--font-display)] text-xl text-espresso sm:text-2xl">
              {title}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3">
          <div className="relative hidden sm:block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            <input
              aria-label="Cari pesanan atau pelanggan"
              className="w-52 rounded-full border border-cocoa/20 bg-cream/40 py-1.5 pl-8 pr-3.5 text-xs text-espresso placeholder:text-muted/70 focus:border-espresso focus:bg-ivory focus:outline-none md:w-64"
              placeholder="Cari pesanan atau pelanggan..."
              type="search"
            />
          </div>

          <button
            aria-label="Notifikasi"
            className="relative rounded-full border border-cocoa/20 bg-cream/40 p-2 text-espresso transition-colors hover:bg-cream"
            type="button"
          >
            <Bell className="h-4 w-4" />
            <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-rose" />
          </button>

          <div className="hidden items-center gap-2 rounded-full border border-cocoa/15 bg-cream/40 py-1 pl-1.5 pr-3 sm:flex">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-espresso text-[0.625rem] font-semibold text-ivory">
              AC
            </span>
            <span className="text-xs font-medium text-espresso">{adminName}</span>
          </div>
        </div>
      </div>
    </header>
  );
}
