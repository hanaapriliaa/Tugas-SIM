import type { ServiceCategory } from "@/lib/services";

type ServiceCategoryCardProps = {
  service: ServiceCategory;
};

export function ServiceCategoryCard({ service }: ServiceCategoryCardProps) {
  return (
    <article className="h-full">
      <div className="flex h-full cursor-default flex-col justify-between gap-2.5 rounded-2xl bg-white p-4 shadow-[0_18px_38px_-30px_rgba(59,43,37,0.5)] ring-1 ring-cocoa/10 transition-transform duration-300 ease-[var(--ease-soft)] hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:p-4.5">
        <span className="text-[0.65rem] font-medium tracking-[0.22em] text-cocoa/65">
          {service.index}
        </span>

        <div className="flex flex-col gap-1">
          <h3 className="font-[family-name:var(--font-display)] text-[1.125rem] leading-snug text-espresso">
            {service.name}
          </h3>
        </div>
      </div>
    </article>
  );
}
