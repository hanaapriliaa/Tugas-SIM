import {
  CheckIcon,
  ClockIcon,
  FileTextIcon,
  ReceiptIcon,
  SlidersIcon,
  TruckIcon,
} from "@/components/ui/icons";
import {
  CUSTOMER_JOURNEY_STAGES,
  getOrderJourney,
  type CustomerJourneyKey,
} from "@/lib/order-journey";
import type { SubmittedOrder } from "@/lib/types/tailor";

type OrderJourneyStepperProps = {
  order: SubmittedOrder;
};

function StageStepIcon({
  stageKey,
  className = "h-4 w-4",
}: {
  stageKey: CustomerJourneyKey;
  className?: string;
}) {
  switch (stageKey) {
    case "pengajuan":
      return <FileTextIcon className={className} />;
    case "konfirmasi":
      return <ClockIcon className={className} />;
    case "pembayaran":
      return <ReceiptIcon className={className} />;
    case "proses":
      return <SlidersIcon className={className} />;
    case "pengiriman":
      return <TruckIcon className={className} />;
    case "selesai":
      return <CheckIcon className={className} />;
  }
}

/**
 * Stepper enam langkah ringkas bergaya Shopee:
 * lingkaran + ikon saja, label hanya untuk tahap aktif, tanpa teks "Menunggu".
 */
export function OrderJourneyStepper({ order }: OrderJourneyStepperProps) {
  const journey = getOrderJourney(order);
  const isCompleted = order.status === "selesai";

  if (journey.isCancelled) {
    return null;
  }

  return (
    <ol className="mt-4 grid grid-cols-6 items-start gap-1">
      {CUSTOMER_JOURNEY_STAGES.map((stage, index) => {
        const isReached =
          isCompleted || (journey.stage !== null && stage.stage < journey.stage);
        const isActive = !isCompleted && journey.stage === stage.stage;
        const isLast = index === CUSTOMER_JOURNEY_STAGES.length - 1;

        return (
          <li
            aria-current={isActive ? "step" : undefined}
            className="relative flex flex-col items-center text-center"
            key={stage.stage}
          >
            {!isLast ? (
              <span
                aria-hidden="true"
                className={`absolute left-1/2 top-4 h-0.5 w-full ${
                  isReached ? "bg-espresso" : "bg-cocoa/15"
                }`}
              />
            ) : null}

            <span
              aria-label={stage.label}
              className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full border transition-colors motion-reduce:transition-none sm:h-9 sm:w-9 ${
                isReached
                  ? "border-espresso bg-espresso text-ivory"
                  : isActive
                    ? "border-espresso bg-blush/50 text-espresso ring-4 ring-blush/30"
                    : "border-cocoa/20 bg-cream/60 text-muted/65"
              }`}
              title={stage.label}
            >
              {isReached ? (
                <CheckIcon className="h-3.5 w-3.5" />
              ) : (
                <StageStepIcon className="h-3.5 w-3.5" stageKey={stage.key} />
              )}
            </span>

            {isActive ? (
              <span className="mt-1.5 text-[0.6875rem] font-semibold leading-tight text-espresso">
                {stage.label}
              </span>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
