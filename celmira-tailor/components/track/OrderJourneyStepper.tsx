import { CheckIcon } from "@/components/ui/icons";
import {
  CUSTOMER_JOURNEY_STAGES,
  getJourneyStepTimestamps,
  getOrderJourney,
} from "@/lib/order-journey";
import { formatDateOnlyId } from "@/lib/order-tracking";
import type { SubmittedOrder } from "@/lib/types/tailor";

type OrderJourneyStepperProps = {
  order: SubmittedOrder;
};

/**
 * Stepper enam langkah bergaya Shopee: lingkaran langkah, garis progres,
 * label, dan tanggal capaian. Hanya menampilkan enam tahap pelanggan;
 * tahap produksi internal tidak ditampilkan di sini.
 */
export function OrderJourneyStepper({ order }: OrderJourneyStepperProps) {
  const journey = getOrderJourney(order);
  const timestamps = getJourneyStepTimestamps(order);
  const isCompleted = order.status === "selesai";

  if (journey.isCancelled) {
    return (
      <div className="mt-5 rounded-2xl border border-status-error-border bg-status-error-bg p-4 text-xs leading-relaxed text-status-error-text">
        <strong className="font-semibold">Pesanan dibatalkan.</strong>{" "}
        {journey.helperText}
      </div>
    );
  }

  return (
    <div className="mt-5 overflow-x-auto pb-1">
      <ol className="flex min-w-[34rem] items-start">
        {CUSTOMER_JOURNEY_STAGES.map((stage, index) => {
          const isReached =
            isCompleted ||
            (journey.stage !== null && stage.stage < journey.stage);
          const isActive = !isCompleted && journey.stage === stage.stage;
          const isLast = index === CUSTOMER_JOURNEY_STAGES.length - 1;
          const timestamp = timestamps[stage.stage];

          return (
            <li
              aria-current={isActive ? "step" : undefined}
              className="relative flex-1"
              key={stage.stage}
            >
              {!isLast ? (
                <span
                  aria-hidden="true"
                  className={`absolute left-1/2 top-5 h-0.5 w-full ${
                    isReached || isActive ? "bg-espresso/70" : "bg-cocoa/15"
                  }`}
                />
              ) : null}

              <div className="relative z-10 flex flex-col items-center px-1 text-center">
                <span
                  className={`flex h-10 w-10 items-center justify-center rounded-full border text-xs font-semibold transition-colors ${
                    isReached
                      ? "border-espresso bg-espresso text-ivory"
                      : isActive
                        ? "border-espresso bg-blush/45 text-espresso ring-4 ring-blush/35"
                        : "border-cocoa/20 bg-cream/60 text-muted"
                  }`}
                >
                  {isReached ? (
                    <CheckIcon className="h-4 w-4" />
                  ) : (
                    stage.stage
                  )}
                </span>

                <span
                  className={`mt-2 text-[0.6875rem] font-semibold leading-tight ${
                    isReached || isActive ? "text-espresso" : "text-muted"
                  }`}
                >
                  {stage.label}
                </span>

                <span className="mt-0.5 min-h-[1rem] text-[0.625rem] leading-tight text-muted">
                  {isReached && timestamp
                    ? formatDateOnlyId(timestamp)
                    : isActive
                      ? "Sedang berjalan"
                      : "Menunggu"}
                </span>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
