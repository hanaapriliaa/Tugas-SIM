"use client";

type AdminSectionPlaceholderProps = {
  title: string;
  description: string;
};

export function AdminSectionPlaceholder({
  title,
  description,
}: AdminSectionPlaceholderProps) {
  return (
    <section className="rounded-2xl border border-dashed border-cocoa/25 bg-ivory p-8 text-center">
      <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-cocoa">
        Tahap Pengembangan Berikutnya
      </p>
      <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl text-espresso">
        {title}
      </h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
        {description}
      </p>
    </section>
  );
}
