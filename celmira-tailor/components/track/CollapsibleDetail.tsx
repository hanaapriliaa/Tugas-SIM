"use client";

import type { ReactNode } from "react";
import { ArrowRight, CloseIcon } from "@/components/ui/icons";

type CollapsibleDetailProps = {
  id: string;
  isOpen: boolean;
  onToggle: () => void;
  summary: ReactNode;
  title: string;
  children: ReactNode;
  asBottomSheetOnMobile?: boolean;
};

export function CollapsibleDetail({
  id,
  isOpen,
  onToggle,
  summary,
  title,
  children,
  asBottomSheetOnMobile = false,
}: CollapsibleDetailProps) {
  return (
    <div className="rounded-2xl border border-cocoa/12 bg-ivory/90">
      <button
        aria-controls={id}
        aria-expanded={isOpen}
        className="flex min-h-[44px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-cream/50 motion-reduce:transition-none"
        onClick={onToggle}
        type="button"
      >
        <div className="min-w-0 flex-1">{summary}</div>
        <ArrowRight
          className={`h-4 w-4 shrink-0 text-cocoa transition-transform duration-200 motion-reduce:transition-none ${
            isOpen ? "rotate-90" : ""
          }`}
        />
      </button>

      {isOpen ? (
        <>
          {/* Desktop / inline panel */}
          <div
            className={`${
              asBottomSheetOnMobile ? "hidden lg:block" : "block"
            } border-t border-cocoa/10 px-4 py-3.5 text-xs`}
            id={id}
          >
            {children}
          </div>

          {/* Mobile bottom sheet */}
          {asBottomSheetOnMobile ? (
            <div
              aria-labelledby={`${id}-sheet-title`}
              aria-modal="true"
              className="fixed inset-0 z-50 flex items-end bg-espresso/45 lg:hidden"
              onClick={onToggle}
              role="dialog"
            >
              <div
                className="max-h-[82vh] w-full overflow-y-auto rounded-t-3xl border-t border-cocoa/15 bg-ivory p-5 shadow-xl"
                onClick={(event) => event.stopPropagation()}
              >
                <div className="mb-4 flex items-center justify-between gap-3 border-b border-cocoa/10 pb-3">
                  <h3
                    className="text-sm font-semibold text-espresso"
                    id={`${id}-sheet-title`}
                  >
                    {title}
                  </h3>
                  <button
                    aria-label={`Tutup ${title}`}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-cocoa/15 text-espresso hover:bg-cream"
                    onClick={onToggle}
                    type="button"
                  >
                    <CloseIcon className="h-4 w-4" />
                  </button>
                </div>
                <div className="text-xs">{children}</div>
              </div>
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
