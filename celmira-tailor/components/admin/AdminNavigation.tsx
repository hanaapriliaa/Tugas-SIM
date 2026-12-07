"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, type RefObject } from "react";
import { BackButton } from "@/components/ui/BackButton";
import {
  BarChartIcon,
  CalendarIcon,
  ChatIcon,
  CloseIcon,
  MenuIcon,
  ReceiptIcon,
  SlidersIcon,
  UsersIcon,
} from "@/components/ui/icons";
import type { AdminIdentity } from "@/lib/chat-client";

export type AdminTab =
  | "orders"
  | "chat"
  | "schedule"
  | "customers"
  | "templates"
  | "analytics";

export const ADMIN_NAV_ITEMS: ReadonlyArray<{ id: AdminTab; label: string }> = [
  { id: "orders", label: "Pesanan & Invoice" },
  { id: "chat", label: "Chat Pelanggan" },
  { id: "schedule", label: "Jadwal & Kapasitas" },
  { id: "customers", label: "Pelanggan" },
  { id: "templates", label: "Template & Kategori" },
  { id: "analytics", label: "Analitik & Keputusan" },
];

export function parseAdminTabParam(raw: string | null): AdminTab | null {
  if (
    raw === "orders" ||
    raw === "chat" ||
    raw === "schedule" ||
    raw === "customers" ||
    raw === "templates" ||
    raw === "analytics"
  ) {
    return raw;
  }
  return null;
}

function renderAdminTabIcon(tab: AdminTab, className = "h-4 w-4 shrink-0") {
  switch (tab) {
    case "orders":
      return <ReceiptIcon className={className} />;
    case "chat":
      return <ChatIcon className={className} />;
    case "schedule":
      return <CalendarIcon className={className} />;
    case "customers":
      return <UsersIcon className={className} />;
    case "templates":
      return <SlidersIcon className={className} />;
    case "analytics":
      return <BarChartIcon className={className} />;
  }
}

function CollapseChevronIcon({ collapsed }: { collapsed: boolean }) {
  return (
    <svg
      aria-hidden="true"
      className={`h-4 w-4 transition-transform duration-300 ${collapsed ? "rotate-180" : ""}`}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.6}
      viewBox="0 0 24 24"
    >
      <path d="m15 6-6 6 6 6" />
    </svg>
  );
}

type AdminDesktopSidebarProps = {
  activeTab: AdminTab;
  unreadChatCount: number;
  admin: AdminIdentity;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  onSelectTab: (tab: AdminTab) => void;
  onLogout: () => Promise<void>;
};

/**
 * Sidebar vertikal kiri khusus desktop (>= lg) yang dapat diciutkan (collapsible).
 */
export function AdminDesktopSidebar({
  activeTab,
  unreadChatCount,
  admin,
  isCollapsed,
  onToggleCollapse,
  onSelectTab,
  onLogout,
}: AdminDesktopSidebarProps) {
  return (
    <aside
      aria-label="Sidebar navigasi Admin Celmira Tailor"
      className={`no-print hidden lg:sticky lg:top-0 lg:z-30 lg:flex lg:h-screen lg:shrink-0 lg:flex-col lg:border-r lg:border-cocoa/12 lg:bg-cream/45 lg:transition-[width] lg:duration-300 lg:ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isCollapsed ? "lg:w-[72px]" : "lg:w-[260px]"
      }`}
    >
      {/* Header Brand & Tombol Toggle Collapse */}
      <div
        className={`flex items-center border-b border-cocoa/10 py-4 ${
          isCollapsed ? "flex-col gap-3 px-2" : "justify-between gap-2 px-4"
        }`}
      >
        <div className={`flex min-w-0 items-center gap-2.5 ${isCollapsed ? "justify-center" : ""}`}>
          {isCollapsed ? (
            <span
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-espresso font-[family-name:var(--font-display)] text-sm font-semibold text-ivory"
              title="Celmira Tailor Admin"
            >
              CT
            </span>
          ) : (
            <div className="min-w-0">
              <Image
                alt="Celmira Boutique"
                className="h-6 w-auto"
                height={533}
                priority
                src="/images/logo.png"
                width={1600}
              />
              <p className="mt-1 truncate text-[0.5625rem] font-semibold uppercase tracking-[0.2em] text-cocoa">
                Celmira Tailor Admin
              </p>
            </div>
          )}
        </div>

        <button
          aria-expanded={!isCollapsed}
          aria-label={isCollapsed ? "Perluas menu" : "Ciutkan menu"}
          className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-cocoa/20 bg-ivory text-espresso transition-colors hover:border-espresso"
          onClick={onToggleCollapse}
          title={isCollapsed ? "Perluas menu" : "Ciutkan menu"}
          type="button"
        >
          <CollapseChevronIcon collapsed={isCollapsed} />
        </button>
      </div>

      {/* Daftar Tab Admin */}
      <nav
        aria-label="Menu Dashboard Admin"
        className={`flex-1 px-2.5 py-4 ${isCollapsed ? "overflow-visible" : "overflow-y-auto"}`}
      >
        <ul className="space-y-1.5">
          {ADMIN_NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            const badge = item.id === "chat" ? unreadChatCount : 0;

            return (
              <li className="group relative" key={item.id}>
                <button
                  aria-current={isActive ? "page" : undefined}
                  aria-label={isCollapsed ? item.label : undefined}
                  className={`relative flex w-full cursor-pointer items-center rounded-xl text-xs font-medium transition-colors duration-200 ${
                    isCollapsed ? "justify-center px-2 py-3" : "justify-between gap-2.5 px-3.5 py-2.5"
                  } ${
                    isActive
                      ? "bg-espresso text-ivory shadow-xs"
                      : "text-espresso/80 hover:bg-ivory/90 hover:text-espresso"
                  }`}
                  onClick={() => onSelectTab(item.id)}
                  title={isCollapsed ? item.label : undefined}
                  type="button"
                >
                  <span className="flex min-w-0 items-center gap-3">
                    {renderAdminTabIcon(
                      item.id,
                      `h-4 w-4 shrink-0 ${isActive ? "text-blush" : "text-cocoa"}`
                    )}
                    {!isCollapsed ? <span className="truncate">{item.label}</span> : null}
                  </span>

                  {/* Badge unread chat */}
                  {badge > 0 ? (
                    isCollapsed ? (
                      <span
                        aria-label={`${badge} pesan belum dibaca`}
                        className="absolute right-1.5 top-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose px-1 text-[0.5625rem] font-bold text-espresso"
                      >
                        {badge > 9 ? "9+" : badge}
                      </span>
                    ) : (
                      <span
                        className={`inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-[0.625rem] font-bold ${
                          isActive ? "bg-ivory text-espresso" : "bg-espresso text-ivory"
                        }`}
                      >
                        {badge}
                      </span>
                    )
                  ) : null}
                </button>

                {/* Tooltip saat sidebar collapsed */}
                {isCollapsed ? (
                  <span
                    className="pointer-events-none absolute left-full top-1/2 z-50 ml-2.5 -translate-y-1/2 whitespace-nowrap rounded-lg bg-espresso px-2.5 py-1.5 text-[0.6875rem] font-medium text-ivory opacity-0 shadow-md transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100"
                    role="tooltip"
                  >
                    {item.label}
                    {badge > 0 ? ` (${badge})` : ""}
                  </span>
                ) : null}
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Identitas Admin & Logout di Bawah */}
      <div className="border-t border-cocoa/10 bg-ivory/70 p-3">
        {!isCollapsed ? (
          <div className="mb-3 px-1">
            <p className="text-[0.5625rem] font-semibold uppercase tracking-[0.18em] text-muted">
              Admin Aktif
            </p>
            <p className="mt-0.5 truncate text-xs font-medium text-espresso" title={admin.email}>
              {admin.email}
            </p>
          </div>
        ) : (
          <div className="mb-2.5 flex justify-center">
            <span
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-cocoa/20 bg-cream text-[0.6875rem] font-semibold uppercase text-espresso"
              title={`Admin Aktif: ${admin.email}`}
            >
              {admin.email.slice(0, 2)}
            </span>
          </div>
        )}

        <div className={`flex flex-col gap-1.5 ${isCollapsed ? "items-center" : ""}`}>
          <button
            aria-label="Keluar dari Admin"
            className={`cursor-pointer rounded-full border border-cocoa/25 bg-ivory text-[0.6875rem] font-medium uppercase tracking-[0.12em] text-espresso transition-colors hover:border-espresso ${
              isCollapsed ? "px-2.5 py-2 text-[0.625rem]" : "w-full px-3.5 py-2"
            }`}
            onClick={() => void onLogout()}
            title="Keluar"
            type="button"
          >
            {isCollapsed ? "Out" : "Keluar"}
          </button>

          {!isCollapsed ? (
            <Link
              className="py-1 text-center text-[0.6875rem] uppercase tracking-[0.14em] text-muted transition-colors hover:text-espresso"
              href="/"
            >
              Lihat Situs →
            </Link>
          ) : null}
        </div>
      </div>
    </aside>
  );
}

type AdminMobileHeaderAndDrawerProps = {
  activeTab: AdminTab;
  unreadChatCount: number;
  admin: AdminIdentity;
  isOpen: boolean;
  canGoBack: boolean;
  onBack: () => void;
  onOpen: () => void;
  onClose: () => void;
  onSelectTab: (tab: AdminTab) => void;
  onLogout: () => Promise<void>;
  returnFocusRef: RefObject<HTMLButtonElement | null>;
};

/**
 * Header ringkas sticky + Drawer slide dari kanan khusus mobile/tablet (< lg).
 */
export function AdminMobileHeaderAndDrawer({
  activeTab,
  unreadChatCount,
  admin,
  isOpen,
  canGoBack,
  onBack,
  onOpen,
  onClose,
  onSelectTab,
  onLogout,
  returnFocusRef,
}: AdminMobileHeaderAndDrawerProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const wasOpenRef = useRef(false);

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

      const timer = window.setTimeout(() => {
        closeButtonRef.current?.focus();
      }, 40);

      return () => {
        window.clearTimeout(timer);
        document.body.style.overflow = prevBodyOverflow;
        document.documentElement.style.overflow = prevHtmlOverflow;
        window.removeEventListener("keydown", onKeyDown);
      };
    }

    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      returnFocusRef.current?.focus();
    }
  }, [isOpen, onClose, returnFocusRef]);

  return (
    <>
      <header className="no-print sticky top-0 z-40 border-b border-cocoa/12 bg-ivory/95 backdrop-blur-md lg:hidden">
        <div className="shell flex h-16 items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            {canGoBack ? <BackButton fallbackHref="/admin" onBack={onBack} /> : null}
            <Image
              alt="Celmira Boutique"
              className="h-7 w-auto shrink-0"
              height={533}
              priority
              src="/images/logo.png"
              width={1600}
            />
            <span className="truncate border-l border-cocoa/20 pl-2.5 text-[0.5625rem] font-semibold uppercase tracking-[0.2em] text-cocoa">
              Admin
            </span>
          </div>

          <button
            aria-controls="admin-mobile-navigation"
            aria-expanded={isOpen}
            aria-label="Buka menu navigasi admin"
            className="relative inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-cocoa/20 bg-ivory text-espresso transition-colors hover:border-espresso"
            onClick={onOpen}
            ref={returnFocusRef}
            type="button"
          >
            <MenuIcon />
            {unreadChatCount > 0 ? (
              <span className="absolute -right-0.5 -top-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose px-1 text-[0.5625rem] font-bold text-espresso">
                {unreadChatCount > 9 ? "9+" : unreadChatCount}
              </span>
            ) : null}
          </button>
        </div>
      </header>

      <div
        aria-hidden={!isOpen}
        className={`no-print fixed inset-0 z-50 lg:hidden ${
          isOpen ? "pointer-events-auto" : "pointer-events-none"
        }`}
        id="admin-mobile-navigation"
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

        {/* Drawer slide dari kanan (maks. 320px / 84vw) */}
        <div
          aria-label="Menu navigasi Admin"
          aria-modal="true"
          className={`absolute inset-y-0 right-0 flex w-[min(320px,84vw)] flex-col bg-ivory shadow-2xl transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isOpen ? "translate-x-0" : "translate-x-full"
          }`}
          role="dialog"
        >
          <div className="flex items-center justify-between border-b border-cocoa/10 px-5 py-4 pt-[max(1rem,env(safe-area-inset-top))]">
            <span className="text-[0.625rem] font-semibold uppercase tracking-[0.22em] text-cocoa">
              Celmira Tailor Admin
            </span>
            <button
              aria-label="Tutup menu navigasi admin"
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-cocoa/20 text-espresso transition-colors hover:border-espresso"
              onClick={onClose}
              ref={closeButtonRef}
              type="button"
            >
              <CloseIcon />
            </button>
          </div>

          <nav aria-label="Navigasi mobile admin" className="flex-1 overflow-y-auto px-4 py-5">
            <ul className="space-y-1.5">
              {ADMIN_NAV_ITEMS.map((item) => {
                const isActive = activeTab === item.id;
                const badge = item.id === "chat" ? unreadChatCount : 0;
                return (
                  <li key={item.id}>
                    <button
                      aria-current={isActive ? "page" : undefined}
                      className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-3.5 py-3 text-left text-sm font-medium transition-colors ${
                        isActive
                          ? "bg-espresso text-ivory"
                          : "text-espresso hover:bg-cream/75"
                      }`}
                      onClick={() => {
                        onSelectTab(item.id);
                        onClose();
                      }}
                      type="button"
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        {renderAdminTabIcon(
                          item.id,
                          `h-4 w-4 shrink-0 ${isActive ? "text-blush" : "text-cocoa"}`
                        )}
                        <span className="truncate">{item.label}</span>
                      </span>
                      {badge > 0 ? (
                        <span
                          className={`inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-[0.625rem] font-bold ${
                            isActive ? "bg-ivory text-espresso" : "bg-espresso text-ivory"
                          }`}
                        >
                          {badge}
                        </span>
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="border-t border-cocoa/10 bg-cream/35 px-5 py-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
            <p className="text-[0.5625rem] font-semibold uppercase tracking-[0.18em] text-muted">
              Admin Aktif
            </p>
            <p className="mt-0.5 truncate text-xs font-medium text-espresso">{admin.email}</p>

            <div className="mt-3.5 flex flex-col gap-2">
              <button
                className="w-full cursor-pointer rounded-full bg-espresso px-5 py-3 text-[0.6875rem] font-medium uppercase tracking-[0.14em] text-ivory transition-colors hover:bg-cocoa"
                onClick={() => {
                  onClose();
                  void onLogout();
                }}
                type="button"
              >
                Keluar
              </button>
              <Link
                className="py-1.5 text-center text-[0.6875rem] uppercase tracking-[0.14em] text-muted transition-colors hover:text-espresso"
                href="/"
                onClick={onClose}
              >
                Lihat Situs →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
