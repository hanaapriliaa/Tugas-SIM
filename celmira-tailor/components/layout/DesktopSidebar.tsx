"use client";

import { useCallback, useEffect, useState } from "react";
import { SiteBrandMark, SiteNavMenu } from "@/components/layout/SiteNavMenu";

const SITE_SIDEBAR_STORAGE_KEY = "celmira_site_sidebar_collapsed";

function CollapseChevronIcon({ collapsed }: { collapsed: boolean }) {
  return (
    <svg
      aria-hidden="true"
      className={`h-4 w-4 transition-transform duration-300 motion-reduce:transition-none ${
        collapsed ? "rotate-180" : ""
      }`}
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

/**
 * Sidebar vertikal kiri khusus desktop (>= lg), collapsible dengan preferensi tersimpan.
 */
export function DesktopSidebar() {
  const [isCollapsed, setIsCollapsed] = useState(false);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(SITE_SIDEBAR_STORAGE_KEY) === "1") {
        setIsCollapsed(true);
      }
    } catch {
      // Abaikan bila localStorage tidak tersedia
    }
  }, []);

  const handleToggle = useCallback(() => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SITE_SIDEBAR_STORAGE_KEY, next ? "1" : "0");
      } catch {
        // Abaikan bila localStorage diblokir
      }
      return next;
    });
  }, []);

  return (
    <aside
      aria-label="Sidebar navigasi Celmira Tailor"
      className={`no-print hidden lg:sticky lg:top-0 lg:z-30 lg:flex lg:h-screen lg:shrink-0 lg:flex-col lg:border-r lg:border-cocoa/12 lg:bg-cream/40 lg:transition-[width] lg:duration-300 lg:ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:lg:transition-none ${
        isCollapsed ? "lg:w-[76px]" : "lg:w-[272px]"
      }`}
    >
      {/* Header Brand & Tombol Toggle Collapse */}
      <div
        className={`flex items-center border-b border-cocoa/10 ${
          isCollapsed ? "flex-col gap-3 px-2 py-4" : "h-20 justify-between gap-2 px-4"
        }`}
      >
        <SiteBrandMark collapsed={isCollapsed} />

        <button
          aria-expanded={!isCollapsed}
          aria-label={isCollapsed ? "Perluas menu" : "Ciutkan menu"}
          className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-cocoa/20 bg-ivory text-espresso transition-colors hover:border-espresso"
          onClick={handleToggle}
          title={isCollapsed ? "Perluas menu" : "Ciutkan menu"}
          type="button"
        >
          <CollapseChevronIcon collapsed={isCollapsed} />
        </button>
      </div>

      {/* Menu Utama & Informasi */}
      <div
        className={`flex-1 px-3 py-5 ${isCollapsed ? "overflow-visible" : "overflow-y-auto"}`}
      >
        <SiteNavMenu collapsed={isCollapsed} idPrefix="desktop-nav" />
      </div>
    </aside>
  );
}
