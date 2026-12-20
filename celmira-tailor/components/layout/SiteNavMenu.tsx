"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { CheckIcon } from "@/components/ui/icons";
import {
  mapOrderStatusToDisplay,
  selectPrimaryGuestOrder,
  type CustomerOrderBadgeTone,
} from "@/lib/order-status-display";
import { fetchCustomerOrdersApi } from "@/lib/orders-client";
import {
  SITE_NAV_GROUPS,
  getLockedStepHint,
  getMaxUnlockedStep,
  type SiteNavIconId,
  type SiteNavItem,
  type SiteNavSubItem,
} from "@/lib/site-nav";
import { loadBookingDraft } from "@/lib/storage/tailor-store";
import type { SubmittedOrder } from "@/lib/types/tailor";

// Cache ringan di memori klien (15 detik) agar perpindahan halaman tidak membebani GET /api/orders
const ORDER_STATUS_CACHE_TTL_MS = 15_000;
let cachedOrders: SubmittedOrder[] | null = null;
let cachedOrdersAt = 0;

export function ScissorsLogoIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.7}
      viewBox="0 0 24 24"
    >
      <circle cx="6" cy="6" r="3" />
      <circle cx="6" cy="18" r="3" />
      <path d="M20 4 8.12 15.88" />
      <path d="M14.47 14.48 20 20" />
      <path d="M8.12 8.12 12 12" />
    </svg>
  );
}

export function SiteBrandMark({ collapsed = false }: { collapsed?: boolean }) {
  return (
    <Link
      aria-label="Celmira Tailor — beranda"
      className={`flex items-center gap-2.5 ${collapsed ? "justify-center" : ""}`}
      href="/"
    >
      {collapsed ? (
        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-cocoa/15 bg-cream shadow-xs">
          <img
            alt="Logo Celmira Tailor"
            className="h-8 w-8 object-contain"
            src="/images/logo.png"
          />
        </span>
      ) : (
        <>
          <img
            alt="Celmira Boutique"
            className="h-9 w-auto shrink-0"
            src="/images/logo.png"
          />
          <span className="border-l border-cocoa/20 pl-2.5 text-[0.5625rem] font-medium uppercase leading-[1.45] tracking-[0.22em] text-muted">
            Tailor
            <br />
            Atelier
          </span>
        </>
      )}
    </Link>
  );
}

function SiteMenuIcon({ id, className = "h-4 w-4 shrink-0" }: { id: SiteNavIconId; className?: string }) {
  const base = {
    "aria-hidden": true as const,
    className,
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.55,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    viewBox: "0 0 24 24",
  };
  switch (id) {
    case "home":
      return (
        <svg {...base}>
          <path d="M3 10.5 12 3l9 7.5" />
          <path d="M5.5 9.5V20h13V9.5" />
        </svg>
      );
    case "catalog":
      return (
        <svg {...base}>
          <rect x="4" y="4" width="6.5" height="6.5" rx="1.2" />
          <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.2" />
          <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.2" />
          <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.2" />
        </svg>
      );
    case "guide":
      return (
        <svg {...base}>
          <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22.5v-17Z" />
          <path d="M8 7h8" />
          <path d="M8 11h6" />
        </svg>
      );
    case "order":
      return (
        <svg {...base}>
          <path d="M6 3h12l2 4v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7l2-4Z" />
          <path d="M4 7h16" />
          <path d="M9 11a3 3 0 0 0 6 0" />
        </svg>
      );
    case "status":
      return (
        <svg {...base}>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M12 7.5V12l3 2" />
        </svg>
      );
    case "account":
      return (
        <svg {...base}>
          <circle cx="12" cy="8.5" r="3.5" />
          <path d="M5 20a7 7 0 0 1 14 0" />
        </svg>
      );
    case "contact":
      return (
        <svg {...base}>
          <path d="M5 6.5h14a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 19 17.5H9.5L5 20.5v-3A1.5 1.5 0 0 1 3.5 16V8A1.5 1.5 0 0 1 5 6.5Z" />
        </svg>
      );
    case "about":
      return (
        <svg {...base}>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M12 11v5" />
          <circle cx="12" cy="8" r="0.8" fill="currentColor" />
        </svg>
      );
    case "privacy":
      return (
        <svg {...base}>
          <path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6l-7-3Z" />
        </svg>
      );
  }
}

function ChevronDownIcon({ rotated }: { rotated: boolean }) {
  return (
    <svg
      aria-hidden="true"
      className={`h-4 w-4 shrink-0 transition-transform duration-200 motion-reduce:transition-none ${
        rotated ? "rotate-180" : ""
      }`}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.6}
      viewBox="0 0 24 24"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function badgeClasses(tone: CustomerOrderBadgeTone): string {
  switch (tone) {
    case "success":
      return "border-status-success-border bg-status-success-bg text-status-success-text";
    case "warning":
      return "border-status-warning-border bg-status-warning-bg text-status-warning-text";
    case "danger":
      return "border-status-error-border bg-status-error-bg text-status-error-text";
    default:
      return "border-status-info-border bg-status-info-bg text-status-info-text";
  }
}

type SiteNavMenuProps = {
  /** Mode sidebar desktop diciutkan (hanya ikon + flyout) */
  collapsed?: boolean;
  /** Callback saat user klik link (mis. menutup drawer mobile otomatis) */
  onNavigate?: () => void;
  /** Prefix unik untuk id aria-controls (desktop vs mobile) */
  idPrefix: string;
};

export function SiteNavMenu({ collapsed = false, onNavigate, idPrefix }: SiteNavMenuProps) {
  const pathname = usePathname();
  const router = useRouter();
  const navRef = useRef<HTMLElement>(null);

  const [activeHash, setActiveHash] = useState<string>("");
  const [activeOrderStep, setActiveOrderStep] = useState<number>(1);
  // Default 1 saat SSR (aman hydration); dihitung dari draf aktual setelah mount
  const [maxUnlockedStep, setMaxUnlockedStep] = useState<number>(1);
  const [lockedStepNotice, setLockedStepNotice] = useState<string | null>(null);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
  const [flyoutId, setFlyoutId] = useState<string | null>(null);

  // State panel dinamis Status Pesanan (khusus sesi guest aktif via GET /api/orders)
  const [guestOrders, setGuestOrders] = useState<SubmittedOrder[]>(cachedOrders ?? []);
  const [ordersLoading, setOrdersLoading] = useState(cachedOrders === null);
  const [ordersError, setOrdersError] = useState<string | null>(null);

  const loadGuestOrders = useCallback(async (force = false) => {
    const now = Date.now();
    if (!force && cachedOrders !== null && now - cachedOrdersAt < ORDER_STATUS_CACHE_TTL_MS) {
      setGuestOrders(cachedOrders);
      setOrdersLoading(false);
      return;
    }
    setOrdersError(null);
    if (cachedOrders === null) setOrdersLoading(true);
    try {
      const data = await fetchCustomerOrdersApi();
      cachedOrders = data.orders;
      cachedOrdersAt = Date.now();
      setGuestOrders(data.orders);
    } catch {
      if (process.env.NODE_ENV === "development") {
        setGuestOrders([]);
        setOrdersError(null);
      } else {
        setOrdersError("Gagal memuat status pesanan.");
      }
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  // Muat status pesanan saat mount, saat jendela fokus kembali, dan saat event order:updated
  useEffect(() => {
    void loadGuestOrders(false);
    const onFocus = () => void loadGuestOrders(false);
    const onOrderUpdated = () => void loadGuestOrders(true);
    window.addEventListener("focus", onFocus);
    window.addEventListener("celmira:order-updated", onOrderUpdated);
    return () => {
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("celmira:order-updated", onOrderUpdated);
    };
  }, [loadGuestOrders]);

  // Sinkronkan hash, langkah aktif, & maxUnlockedStep dari draf aktual
  useEffect(() => {
    const syncLocation = () => {
      setActiveHash(window.location.hash.replace(/^#/, ""));
      const draftMax = getMaxUnlockedStep(loadBookingDraft());
      setMaxUnlockedStep(draftMax);
      const params = new URLSearchParams(window.location.search);
      const rawStep = Number(params.get("langkah"));
      if (Number.isInteger(rawStep) && rawStep >= 1 && rawStep <= 5) {
        setActiveOrderStep(Math.min(rawStep, draftMax));
      }
    };
    syncLocation();

    const onStepEvent = (event: Event) => {
      const detail = (
        event as CustomEvent<{ step?: number; maxUnlockedStep?: number }>
      ).detail;
      if (detail?.step && detail.step >= 1 && detail.step <= 5) {
        setActiveOrderStep(detail.step);
      }
      if (
        detail?.maxUnlockedStep &&
        detail.maxUnlockedStep >= 1 &&
        detail.maxUnlockedStep <= 5
      ) {
        setMaxUnlockedStep(detail.maxUnlockedStep);
        setLockedStepNotice(null);
      }
    };

    window.addEventListener("hashchange", syncLocation);
    window.addEventListener("storage", syncLocation);
    window.addEventListener("celmira:booking-step-change", onStepEvent);
    return () => {
      window.removeEventListener("hashchange", syncLocation);
      window.removeEventListener("storage", syncLocation);
      window.removeEventListener("celmira:booking-step-change", onStepEvent);
    };
  }, [pathname]);

  // Buka otomatis grup accordion yang berisi halaman aktif
  useEffect(() => {
    setOpenGroups((prev) => {
      const next = { ...prev };
      for (const group of SITE_NAV_GROUPS) {
        for (const item of group.items) {
          if (item.type === "accordion" || item.type === "dynamic-status") {
            const matches = item.basePaths.some(
              (base) => pathname === base || pathname.startsWith(`${base}/`)
            );
            if (matches) {
              next[item.id] = true;
            }
          }
        }
      }
      return next;
    });
    setFlyoutId(null);
  }, [pathname]);

  // Tutup flyout (mode collapsed) dengan Escape atau klik di luar
  useEffect(() => {
    if (!flyoutId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFlyoutId(null);
    };
    const onPointerDown = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setFlyoutId(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("mousedown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("mousedown", onPointerDown);
    };
  }, [flyoutId]);

  const toggleGroup = (id: string) => {
    if (collapsed) {
      setFlyoutId((prev) => (prev === id ? null : id));
      return;
    }
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const isLinkActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const isSubItemActive = (sub: SiteNavSubItem) => {
    if (sub.stepNumber) {
      return pathname === "/orders" && activeOrderStep === sub.stepNumber;
    }
    const [basePath] = sub.href.split("#");
    const pathMatches = pathname === basePath || pathname.startsWith(`${basePath}/`);
    if (!pathMatches) return false;
    if (sub.anchorId) {
      return activeHash === sub.anchorId;
    }
    return true;
  };

  const handleSubItemClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    sub: SiteNavSubItem
  ) => {
    setFlyoutId(null);
    onNavigate?.();

    if (sub.stepNumber && pathname === "/orders") {
      event.preventDefault();
      window.dispatchEvent(
        new CustomEvent("celmira:booking-step-request", {
          detail: { step: sub.stepNumber },
        })
      );
      return;
    }

    if (sub.anchorId) {
      const [basePath] = sub.href.split("#");
      if (pathname === basePath) {
        const el = document.getElementById(sub.anchorId);
        if (el) {
          const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
          el.focus({ preventScroll: true });
        }
        setActiveHash(sub.anchorId);
      }
    }
  };

  const { primaryOrder, activeCount, totalCount } = selectPrimaryGuestOrder(guestOrders);

  const renderStatusPanelContent = () => {
    if (ordersLoading) {
      return (
        <div className="rounded-xl border border-cocoa/12 bg-ivory/80 p-3 text-xs text-muted">
          Memuat status pesanan...
        </div>
      );
    }

    if (ordersError) {
      return (
        <div className="rounded-xl border border-red-800/20 bg-red-50/70 p-3 text-xs text-red-900">
          <p>{ordersError}</p>
          <button
            className="mt-2 cursor-pointer font-semibold underline underline-offset-2"
            onClick={() => void loadGuestOrders(true)}
            type="button"
          >
            Coba lagi
          </button>
        </div>
      );
    }

    if (!primaryOrder) {
      return (
        <div className="rounded-xl border border-cocoa/12 bg-ivory/85 p-3 text-xs">
          <p className="font-medium text-espresso">Belum ada pesanan</p>
          <div className="mt-1.5 flex flex-col items-start gap-1">
            <Link
              className="inline-block font-medium text-cocoa underline underline-offset-4 hover:text-espresso"
              href="/orders?langkah=1"
              onClick={() => {
                setFlyoutId(null);
                onNavigate?.();
              }}
            >
              Mulai Pesanan →
            </Link>
            <Link
              className="inline-block font-medium text-muted underline underline-offset-4 hover:text-espresso"
              href="/track"
              onClick={() => {
                setFlyoutId(null);
                onNavigate?.();
              }}
            >
              Lacak Pesanan →
            </Link>
          </div>
        </div>
      );
    }

    const display = mapOrderStatusToDisplay(
      primaryOrder.status,
      primaryOrder.productionStage,
      primaryOrder
    );
    return (
      <div className="space-y-2">
        <button
          className="w-full cursor-pointer rounded-xl border border-cocoa/15 bg-ivory p-3 text-left transition-colors hover:border-espresso/40"
          onClick={() => {
            setFlyoutId(null);
            onNavigate?.();
            router.push(`/track?code=${encodeURIComponent(primaryOrder.orderCode)}`);
          }}
          type="button"
        >
          <span
            className={`inline-flex rounded-full border px-2.5 py-0.5 text-[0.625rem] font-semibold ${badgeClasses(
              display.tone
            )}`}
          >
            {display.badge}
          </span>
          <p className="mt-2 text-xs font-semibold text-espresso">{display.stageLabel}</p>
          <p className="mt-0.5 text-[0.6875rem] leading-snug text-muted">{display.helperText}</p>
        </button>

        {activeCount > 1 || totalCount > 1 ? (
          <Link
            className="block px-1 text-[0.6875rem] font-medium text-cocoa underline underline-offset-4 hover:text-espresso"
            href="/track"
            onClick={() => {
              setFlyoutId(null);
              onNavigate?.();
            }}
          >
            Lihat semua pesanan ({totalCount})
          </Link>
        ) : null}
      </div>
    );
  };

  const renderAccordionChildren = (item: Extract<SiteNavItem, { type: "accordion" }>) => {
    const lockedHint = getLockedStepHint(maxUnlockedStep);
    const hasSteps = item.children.some((c) => Boolean(c.stepNumber));

    return (
      <div className="space-y-2">
        <ul className="space-y-1">
          {item.children.map((sub) => {
            const subActive = isSubItemActive(sub);
            const isStepLocked = Boolean(sub.stepNumber && sub.stepNumber > maxUnlockedStep);
            const isStepDone = Boolean(
              sub.stepNumber && sub.stepNumber < maxUnlockedStep && !subActive
            );

            if (isStepLocked) {
              return (
                <li key={sub.id}>
                  <button
                    aria-disabled="true"
                    aria-label={`${sub.label} — Terkunci. ${lockedHint}`}
                    className="flex min-h-[40px] w-full cursor-not-allowed items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-muted/65 opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cocoa"
                    onClick={(event) => {
                      event.preventDefault();
                      setLockedStepNotice(lockedHint);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        setLockedStepNotice(lockedHint);
                      }
                    }}
                    title={lockedHint}
                    type="button"
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-cocoa/20 text-[0.625rem] font-semibold text-muted/70">
                        {sub.stepNumber}
                      </span>
                      <span className="truncate">{sub.label}</span>
                    </span>
                  </button>
                </li>
              );
            }

            return (
              <li key={sub.id}>
                <Link
                  aria-current={subActive ? "page" : undefined}
                  className={`flex min-h-[40px] items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors ${
                    subActive
                      ? "bg-espresso text-ivory"
                      : "text-muted hover:bg-ivory hover:text-espresso"
                  }`}
                  href={sub.href}
                  onClick={(event) => {
                    setLockedStepNotice(null);
                    handleSubItemClick(event, sub);
                  }}
                >
                  {sub.stepNumber ? (
                    <span
                      className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[0.625rem] font-semibold ${
                        subActive
                          ? "border-ivory/40 bg-ivory text-espresso"
                          : isStepDone
                            ? "border-cocoa bg-cocoa text-ivory"
                            : "border-cocoa/30 text-cocoa"
                      }`}
                    >
                      {isStepDone ? <CheckIcon className="h-3 w-3" /> : sub.stepNumber}
                    </span>
                  ) : (
                    <span
                      aria-hidden="true"
                      className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                        subActive ? "bg-blush" : "bg-cocoa/50"
                      }`}
                    />
                  )}
                  <span className="truncate">{sub.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>

        {hasSteps && lockedStepNotice ? (
          <div
            className="rounded-lg border border-status-warning-border bg-status-warning-bg px-2.5 py-2 text-[0.6875rem] leading-snug text-status-warning-text"
            role="status"
          >
            <p className="font-semibold">Tahapan belum dapat dibuka</p>
            <p className="mt-0.5 font-normal">
              Data pada langkah {maxUnlockedStep} belum lengkap sehingga tahapan berikutnya masih
              terkunci. Selesaikan langkah {maxUnlockedStep} terlebih dahulu untuk melanjutkan.
            </p>
          </div>
        ) : null}
      </div>
    );
  };

  return (
    <nav aria-label="Navigasi utama" className="space-y-5" ref={navRef}>
      {SITE_NAV_GROUPS.map((group, groupIdx) => (
        <div
          className={groupIdx > 0 ? "border-t border-cocoa/12 pt-5" : ""}
          key={group.id}
        >
          {!collapsed ? (
            <p className="mb-2 px-3 text-[0.625rem] font-semibold uppercase tracking-[0.22em] text-muted">
              {group.label}
            </p>
          ) : null}

          <ul className="space-y-1.5">
            {group.items.map((item) => {
              if (item.type === "link") {
                const active = isLinkActive(item.href);
                return (
                  <li className="group relative" key={item.id}>
                    <Link
                      aria-current={active ? "page" : undefined}
                      aria-label={collapsed ? item.label : undefined}
                      className={`group flex min-h-[44px] items-center rounded-xl text-[0.8125rem] font-medium transition-all duration-200 motion-reduce:transition-none ${
                        collapsed ? "justify-center px-2" : "gap-3 px-3.5"
                      } ${
                        active
                          ? "bg-espresso text-ivory shadow-[0_6px_16px_-4px_rgba(59,43,37,0.35)]"
                          : "text-espresso/85 hover:translate-x-0.5 hover:bg-sand/35 hover:text-espresso motion-reduce:hover:translate-x-0"
                      }`}
                      href={item.href}
                      onClick={() => {
                        setFlyoutId(null);
                        onNavigate?.();
                      }}
                      title={collapsed ? item.label : undefined}
                    >
                      <SiteMenuIcon
                        className={`h-4 w-4 shrink-0 ${active ? "text-blush" : "text-cocoa"}`}
                        id={item.icon}
                      />
                      {!collapsed ? <span className="truncate">{item.label}</span> : null}
                    </Link>

                    {collapsed ? (
                      <span
                        className="pointer-events-none absolute left-full top-1/2 z-50 ml-2.5 -translate-y-1/2 whitespace-nowrap rounded-lg bg-espresso px-2.5 py-1.5 text-[0.6875rem] font-medium text-ivory opacity-0 shadow-md transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100"
                        role="tooltip"
                      >
                        {item.label}
                      </span>
                    ) : null}
                  </li>
                );
              }

              const isExpanded = collapsed ? flyoutId === item.id : Boolean(openGroups[item.id]);
              const panelId = `${idPrefix}-panel-${item.id}`;
              const hasActiveChild = item.basePaths.some(
                (base) => pathname === base || pathname.startsWith(`${base}/`)
              );

              return (
                <li
                  className={`relative rounded-xl transition-colors ${
                    !collapsed && isExpanded
                      ? "border border-cocoa/12 bg-cream/65"
                      : "border border-transparent"
                  }`}
                  key={item.id}
                >
                  <button
                    aria-controls={panelId}
                    aria-expanded={isExpanded}
                    aria-label={collapsed ? item.label : undefined}
                    className={`flex min-h-[44px] w-full cursor-pointer items-center rounded-xl text-[0.8125rem] font-medium transition-colors ${
                      collapsed
                        ? "justify-center px-2"
                        : "justify-between gap-2 px-3.5"
                    } ${
                      hasActiveChild
                        ? "text-espresso"
                        : "text-espresso/85 hover:bg-ivory/80 hover:text-espresso"
                    }`}
                    onClick={() => toggleGroup(item.id)}
                    title={collapsed ? item.label : undefined}
                    type="button"
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <SiteMenuIcon
                        className={`h-4 w-4 shrink-0 ${
                          hasActiveChild ? "text-espresso" : "text-cocoa"
                        }`}
                        id={item.icon}
                      />
                      {!collapsed ? <span className="truncate">{item.label}</span> : null}
                    </span>
                    {!collapsed ? <ChevronDownIcon rotated={isExpanded} /> : null}
                  </button>

                  {/* Submenu inline (expanded desktop & mobile drawer) */}
                  {!collapsed ? (
                    <div
                      className={`grid transition-[grid-template-rows,opacity] duration-200 motion-reduce:transition-none ${
                        isExpanded
                          ? "grid-rows-[1fr] opacity-100"
                          : "grid-rows-[0fr] opacity-0"
                      }`}
                      id={panelId}
                    >
                      <div className="overflow-hidden">
                        <div className="px-3 pb-3 pt-1">
                          {item.type === "dynamic-status"
                            ? renderStatusPanelContent()
                            : renderAccordionChildren(item)}
                        </div>
                      </div>
                    </div>
                  ) : null}

                  {/* Flyout popover di sisi kanan sidebar saat mode collapsed */}
                  {collapsed && isExpanded ? (
                    <div
                      className="absolute left-full top-0 z-50 ml-2.5 w-60 rounded-2xl border border-cocoa/15 bg-ivory p-3 shadow-xl"
                      id={panelId}
                    >
                      <p className="mb-2 border-b border-cocoa/10 pb-1.5 text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-cocoa">
                        {item.label}
                      </p>
                      {item.type === "dynamic-status"
                        ? renderStatusPanelContent()
                        : renderAccordionChildren(item)}
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
