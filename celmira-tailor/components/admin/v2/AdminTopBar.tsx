"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Bell, Menu, MessageSquare, PackageCheck, Search } from "lucide-react";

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
  const router = useRouter();
  const [searchValue, setSearchValue] = useState("");
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!notifOpen) return;
    const handleOutside = (event: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setNotifOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setNotifOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [notifOpen]);

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const q = searchValue.trim();
    if (!q) {
      router.push("/admin/pesanan");
      return;
    }
    router.push(`/admin/pesanan?q=${encodeURIComponent(q)}`);
  };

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
          <form className="relative hidden sm:block" onSubmit={handleSearchSubmit}>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            <input
              aria-label="Cari pesanan atau pelanggan"
              className="w-52 rounded-full border border-cocoa/20 bg-cream/40 py-1.5 pl-8 pr-3.5 text-xs text-espresso placeholder:text-muted/70 focus:border-espresso focus:bg-ivory focus:outline-none md:w-64"
              onChange={(event) => setSearchValue(event.target.value)}
              placeholder="Cari pesanan atau pelanggan..."
              type="search"
              value={searchValue}
            />
          </form>

          <div className="relative" ref={notifRef}>
            <button
              aria-expanded={notifOpen}
              aria-haspopup="menu"
              aria-label="Notifikasi"
              className="relative rounded-full border border-cocoa/20 bg-cream/40 p-2 text-espresso transition-colors hover:bg-cream"
              onClick={() => setNotifOpen((prev) => !prev)}
              type="button"
            >
              <Bell className="h-4 w-4" />
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-rose" />
            </button>

            {notifOpen ? (
              <div
                className="absolute right-0 mt-2 w-72 rounded-2xl border border-cocoa/15 bg-ivory p-3 shadow-lg"
                role="menu"
              >
                <p className="px-2 pb-2 text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-cocoa">
                  Pintasan Notifikasi
                </p>
                <div className="space-y-1">
                  <Link
                    className="flex items-start gap-2.5 rounded-xl px-2.5 py-2 text-xs text-espresso transition-colors hover:bg-cream/70"
                    href="/admin/pesanan"
                    onClick={() => setNotifOpen(false)}
                    role="menuitem"
                  >
                    <PackageCheck className="mt-0.5 h-4 w-4 shrink-0 text-cocoa" />
                    <span>
                      <span className="block font-medium">Kelola Pesanan & Verifikasi</span>
                      <span className="block text-[0.6875rem] text-muted">
                        Cek penawaran baru, bukti DP, dan pelunasan.
                      </span>
                    </span>
                  </Link>
                  <Link
                    className="flex items-start gap-2.5 rounded-xl px-2.5 py-2 text-xs text-espresso transition-colors hover:bg-cream/70"
                    href="/admin/chat"
                    onClick={() => setNotifOpen(false)}
                    role="menuitem"
                  >
                    <MessageSquare className="mt-0.5 h-4 w-4 shrink-0 text-cocoa" />
                    <span>
                      <span className="block font-medium">Pesan Pelanggan</span>
                      <span className="block text-[0.6875rem] text-muted">
                        Buka inbox konsultasi dan balasan pelanggan.
                      </span>
                    </span>
                  </Link>
                </div>
              </div>
            ) : null}
          </div>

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
