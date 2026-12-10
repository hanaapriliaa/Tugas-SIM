"use client";

import { CheckIcon, LockIcon } from "@/components/ui/icons";
import { getLockedStepHint } from "@/lib/site-nav";

export type BookingStepMeta = {
  number: number;
  shortTitle: string;
  title: string;
};

export const BOOKING_STEPS: BookingStepMeta[] = [
  { number: 1, shortTitle: "Kategori & Desain", title: "Kategori & Desain" },
  { number: 2, shortTitle: "Detail Desain", title: "Detail Desain" },
  { number: 3, shortTitle: "Ukuran", title: "Ukuran" },
  { number: 4, shortTitle: "Identitas", title: "Identitas" },
  { number: 5, shortTitle: "Ringkasan", title: "Ringkasan" },
];

type BookingStepperProps = {
  currentStep: number;
  highestUnlockedStep: number;
  onSelectStep: (step: number) => void;
  onLockedStepClick?: (step: number, hint: string) => void;
};

export function BookingStepper({
  currentStep,
  highestUnlockedStep,
  onSelectStep,
  onLockedStepClick,
}: BookingStepperProps) {
  const lockedHint = getLockedStepHint(highestUnlockedStep);

  return (
    <nav aria-label="Tahapan pengajuan pesanan" className="border-y border-cocoa/12 bg-cream/55">
      <div className="shell py-4">
        <ol className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5 lg:gap-3">
          {BOOKING_STEPS.map((step) => {
            const isCurrent = step.number === currentStep;
            const isDone = step.number < highestUnlockedStep && !isCurrent;
            const isLocked = step.number > highestUnlockedStep;

            return (
              <li key={step.number}>
                <button
                  aria-current={isCurrent ? "step" : undefined}
                  aria-disabled={isLocked ? "true" : undefined}
                  aria-label={
                    isLocked ? `${step.shortTitle} — Terkunci. ${lockedHint}` : undefined
                  }
                  className={`flex w-full items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-left transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cocoa ${
                    isCurrent
                      ? "border-espresso bg-espresso text-ivory shadow-sm"
                      : isDone
                        ? "cursor-pointer border-cocoa/25 bg-ivory text-espresso hover:border-cocoa"
                        : !isLocked
                          ? "cursor-pointer border-cocoa/15 bg-ivory/75 text-espresso hover:border-cocoa/40"
                          : "cursor-not-allowed border-cocoa/10 bg-ivory/40 text-muted/65 opacity-70"
                  }`}
                  onClick={(event) => {
                    if (isLocked) {
                      event.preventDefault();
                      onLockedStepClick?.(step.number, lockedHint);
                      return;
                    }
                    onSelectStep(step.number);
                  }}
                  onKeyDown={(event) => {
                    if (isLocked && (event.key === "Enter" || event.key === " ")) {
                      event.preventDefault();
                      onLockedStepClick?.(step.number, lockedHint);
                    }
                  }}
                  title={isLocked ? lockedHint : step.title}
                  type="button"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[0.6875rem] font-semibold ${
                        isCurrent
                          ? "bg-ivory text-espresso"
                          : isDone
                            ? "bg-cocoa text-ivory"
                            : "border border-cocoa/25 text-cocoa"
                      }`}
                    >
                      {isDone ? <CheckIcon className="h-3.5 w-3.5" /> : step.number}
                    </span>
                    <span className="min-w-0 truncate text-xs font-medium tracking-[0.02em]">
                      {step.shortTitle}
                    </span>
                  </span>
                  {isLocked ? (
                    <LockIcon className="h-3.5 w-3.5 shrink-0 text-muted/70" />
                  ) : null}
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </nav>
  );
}
