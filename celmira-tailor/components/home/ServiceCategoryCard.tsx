import type { ServiceCategory } from "@/lib/services";

type ServiceCategoryCardProps = {
  service: ServiceCategory;
};

export function ServiceCategoryCard({ service }: ServiceCategoryCardProps) {
  return (
    <article className="h-full">
      <div className="flex h-full cursor-default flex-col justify-between gap-2.5 rounded-2xl border border-cocoa/12 bg-ivory p-4 transition-colors duration-300 hover:border-cocoa/25 hover:bg-cream/40 sm:p-4.5">
        <span className="text-[0.65rem] font-medium tracking-[0.22em] text-cocoa/65">
          {service.index}
        </span>

        <div className="flex flex-col gap-1">
          <h3 className="font-[family-name:var(--font-display)] text-[1.125rem] leading-snug text-espresso">
            {service.name}
          </h3>
          <p className="text-pretty text-[0.8125rem] leading-[1.55] text-muted">
            {service.description}
          </p>
        </div>
      </div>
    </article>
  );
}
