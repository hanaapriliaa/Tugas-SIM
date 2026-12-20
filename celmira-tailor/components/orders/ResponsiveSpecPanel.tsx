"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { ArrowRight, CheckIcon } from "@/components/ui/icons";

export type SpecPanelItem = {
  id: string;
  label: string;
  value: string;
  badge?: string;
  colorHex?: string;
  completed?: boolean;
  hasError?: boolean;
};

type ResponsiveSpecPanelProps = {
  title?: string;
  items: SpecPanelItem[];
  activeId: string | null;
  onSelect: (id: string | null) => void;
  renderDetail: (item: SpecPanelItem) => ReactNode;
};

function subscribeDesktopMedia(callback: () => void) {
  const mql = window.matchMedia("(min-width: 768px)");
  mql.addEventListener("change", callback);
  return () => mql.removeEventListener("change", callback);
}

function getDesktopMediaSnapshot() {
  return window.matchMedia("(min-width: 768px)").matches;
}

function getDesktopMediaServerSnapshot() {
  return true;
}

export function useIsDesktopViewport(): boolean {
  return useSyncExternalStore(
    subscribeDesktopMedia,
    getDesktopMediaSnapshot,
    getDesktopMediaServerSnapshot
  );
}

export function ResponsiveSpecPanel({
  title,
  items,
  activeId,
  onSelect,
  renderDetail,
}: ResponsiveSpecPanelProps) {
  const isDesktop = useIsDesktopViewport();
  const activeItem = items.find((item) => item.id === activeId) ?? items[0] ?? null;

  if (isDesktop) {
    return (
      <div className="grid items-start gap-4 md:grid-cols-[15rem_minmax(0,1fr)]">
        {/* Daftar Tab / Kelompok Spesifikasi di Kiri */}
        <div
          aria-label={title ?? "Kelompok spesifikasi"}
          className="flex flex-col gap-2"
          role="tablist"
        >
          {items.map((item) => {
            const isActive = activeItem?.id === item.id;
            return (
              <button
                aria-selected={isActive}
                className={`group flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-2xl border px-3.5 py-3 text-left transition-all duration-200 ${
                  item.hasError
                    ? "border-rose bg-ivory ring-1 ring-rose/45"
                    : isActive
                      ? "border-espresso bg-espresso text-ivory shadow-xs"
                      : "border-cocoa/16 bg-ivory text-espresso hover:border-cocoa/45 hover:bg-cream/60"
                }`}
                key={item.id}
                onClick={() => onSelect(item.id)}
                role="tab"
                type="button"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`text-[0.6875rem] font-semibold uppercase tracking-[0.14em] ${
                        isActive ? "text-ivory/80" : "text-cocoa"
                      }`}
                    >
                      {item.label}
                    </span>
                    {item.badge ? (
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[0.5625rem] font-medium ${
                          isActive
                            ? "bg-ivory/15 text-ivory"
                            : "bg-cream text-cocoa"
                        }`}
                      >
                        {item.badge}
                      </span>
                    ) : null}
                  </div>
                  <div className="mt-1 flex items-center gap-2">
                    {item.colorHex ? (
                      <span
                        className="h-3.5 w-3.5 shrink-0 rounded-full border border-cocoa/25"
                        style={{ backgroundColor: item.colorHex }}
                      />
                    ) : null}
                    <span
                      className={`truncate text-xs font-medium ${
                        isActive ? "text-ivory" : "text-espresso"
                      }`}
                    >
                      {item.value}
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  {item.completed ? (
                    <span
                      aria-label="Sudah dipilih"
                      className={`inline-flex h-5 w-5 items-center justify-center rounded-full ${
                        isActive ? "bg-ivory/20 text-ivory" : "bg-cream text-cocoa"
                      }`}
                    >
                      <CheckIcon className="h-3 w-3" />
                    </span>
                  ) : null}
                  <ArrowRight
                    className={`h-3.5 w-3.5 transition-transform ${
                      isActive
                        ? "translate-x-0.5 text-ivory"
                        : "text-muted opacity-40 group-hover:opacity-100"
                    }`}
                  />
                </div>
              </button>
            );
          })}
        </div>

        {/* Panel Pilihan Detail di Samping Spesifikasi yang Diklik */}
        <div
          className="min-w-0 rounded-2xl border border-cocoa/15 bg-cream/40 p-5"
          role="tabpanel"
        >
          {activeItem ? renderDetail(activeItem) : null}
        </div>
      </div>
    );
  }

  // Tampilan Mobile: Accordion (pilihan muncul tepat di bawah spesifikasi yang diklik)
  return (
    <div className="flex flex-col gap-2.5">
      {items.map((item) => {
        const isOpen = activeId === item.id;
        return (
          <div
            className={`overflow-hidden rounded-2xl border transition-all ${
              item.hasError
                ? "border-rose bg-ivory ring-1 ring-rose/45"
                : isOpen
                  ? "border-espresso bg-ivory shadow-xs"
                  : "border-cocoa/16 bg-ivory/90"
            }`}
            key={item.id}
          >
            <button
              aria-expanded={isOpen}
              className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left"
              onClick={() => onSelect(isOpen ? null : item.id)}
              type="button"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-cocoa">
                    {item.label}
                  </span>
                  {item.badge ? (
                    <span className="rounded-full bg-cream px-2 py-0.5 text-[0.5625rem] font-medium text-cocoa">
                      {item.badge}
                    </span>
                  ) : null}
                </div>
                <div className="mt-1 flex items-center gap-2">
                  {item.colorHex ? (
                    <span
                      className="h-3.5 w-3.5 shrink-0 rounded-full border border-cocoa/25"
                      style={{ backgroundColor: item.colorHex }}
                    />
                  ) : null}
                  <span className="truncate text-sm font-medium text-espresso">
                    {item.value}
                  </span>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {item.completed ? (
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-cream text-cocoa">
                    <CheckIcon className="h-3 w-3" />
                  </span>
                ) : null}
                <span
                  aria-hidden="true"
                  className={`inline-flex h-7 w-7 items-center justify-center rounded-full border text-xs transition-transform ${
                    isOpen
                      ? "rotate-180 border-espresso bg-espresso text-ivory"
                      : "border-cocoa/20 bg-cream/60 text-espresso"
                  }`}
                >
                  ▾
                </span>
              </div>
            </button>

            {isOpen ? (
              <div className="border-t border-cocoa/12 bg-cream/35 p-4">
                {renderDetail(item)}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
