import Link from "next/link";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { ArrowUpRight } from "@/components/ui/icons";

const timelineSteps = [
  "Pilih Kategori & Desain",
  "Lengkapi Detail Pesanan",
  "Konfirmasi & Pembayaran DP",
  "Proses Produksi",
  "Pelunasan & Penerimaan",
] as const;

export function ProcessSteps() {
  return (
    <section
      aria-labelledby="cara-pemesanan-title"
      className="shell py-20 sm:py-24 lg:py-28"
      id="cara-pemesanan"
    >
      <header className="max-w-2xl">
        <SectionHeading
          description="Ayo wujudkan busana impian Anda."
          eyebrow="How to Order"
          title={<span id="cara-pemesanan-title">Alur Pemesanan</span>}
        />
      </header>

      <ol className="mt-14 grid border-t border-cocoa/15 sm:mt-16 lg:grid-cols-5 lg:divide-x lg:divide-cocoa/12">
        {timelineSteps.map((title, index) => {
          const number = String(index + 1).padStart(2, "0");
          const isActive = index === 0;

          return (
            <li
              className="group flex items-baseline gap-5 border-b border-cocoa/10 py-7 last:border-b-0 sm:gap-8 sm:py-8 lg:flex-col lg:items-start lg:gap-0 lg:border-b-0 lg:py-10 lg:pl-6 lg:first:pl-0 lg:last:pr-0"
              key={number}
            >
              <span
                className={`shrink-0 font-[family-name:var(--font-display)] text-[1.9rem] leading-none tracking-[-0.02em] sm:text-[2.25rem] lg:text-[2.6rem] ${
                  isActive ? "text-espresso" : "text-cocoa/65"
                }`}
              >
                {number}
              </span>

              <span
                aria-hidden="true"
                className={`hidden h-px w-10 lg:mt-7 lg:block ${
                  isActive ? "bg-cocoa/30" : "bg-cocoa/15"
                }`}
              />

              <h3 className="text-[0.95rem] leading-[1.45] text-espresso lg:mt-5 lg:max-w-[11rem] lg:text-[1.05rem]">
                {title}
              </h3>
            </li>
          );
        })}
      </ol>

      <div className="flex flex-col gap-3 border-t border-cocoa/15 pt-6 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
        <p className="text-[0.625rem] uppercase tracking-[0.2em] text-muted">
          Klik tombol di samping untuk informasi lengkap.
        </p>
        <Link
          className="group inline-flex w-fit items-center gap-2 rounded-full bg-espresso px-6 py-3 text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-ivory shadow-[0_12px_26px_-18px_rgba(59,43,37,0.9)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-cocoa hover:shadow-[0_14px_32px_-12px_rgba(92,58,46,0.65)] focus-visible:bg-cocoa active:translate-y-0 active:bg-espresso/90 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
          href="/cara-pemesanan"
        >
          Cara Pemesanan
          <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </Link>
      </div>
    </section>
  );
}
