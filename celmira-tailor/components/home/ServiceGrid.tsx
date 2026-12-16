import { ServiceCategoryCard } from "@/components/home/ServiceCategoryCard";
import Link from "next/link";
import { ArrowRight } from "@/components/ui/icons";
import { serviceCategories } from "@/lib/services";

export function ServiceGrid() {
  return (
    <section
      aria-labelledby="layanan-title"
      className="bg-cream/35 py-20 sm:py-24 lg:py-28"
      id="layanan"
    >
      <div className="shell">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,39fr)_minmax(0,61fr)] lg:items-start lg:gap-14 xl:gap-16">
          {/* Kolom kiri (± 39%) — Pengantar Editorial (sticky di desktop) */}
          <div className="flex flex-col gap-5 lg:sticky lg:top-24">
            <p className="eyebrow">Kategori Pesanan</p>
            <h2
              className="text-balance font-[family-name:var(--font-display)] text-[2rem] leading-[1.14] text-espresso sm:text-[2.45rem] lg:text-[2.6rem]"
              id="layanan-title"
            >
              Dari Kebutuhan Sederhana hingga Momen Istimewa.
            </h2>
            <p className="max-w-md text-pretty text-[0.9375rem] leading-[1.8] text-muted">
              Celmira Boutique menghadirkan layanan jahit dan custom busana dengan pengerjaan yang
              memperhatikan detail, ukuran, serta kebutuhan setiap pelanggan.
            </p>
            <div className="pt-1">
              <Link
                className="group inline-flex w-fit items-center gap-2 rounded-full border border-cocoa/25 bg-ivory/80 px-4 py-2 text-[0.6875rem] font-medium uppercase tracking-[0.16em] text-espresso transition-all duration-200 ease-out hover:border-espresso/60 hover:bg-cream/70 active:scale-[0.97] active:bg-cream"
                href="/catalog"
              >
                Lihat Katalog Jahit
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>
            </div>
            <p className="max-w-sm pt-1 text-xs leading-relaxed text-muted/85">
              Setiap kebutuhan memiliki cerita. Mari mulai rancang busana Anda bersama Celmira
              Boutique.
            </p>
          </div>

          {/* Kolom kanan (± 61%) — 8 Kartu Kategori (2 kolom × 4 baris, scroll independen di desktop) */}
          <div
            aria-label="Daftar kategori layanan"
            className="lg:max-h-[min(34rem,calc(100vh-9rem))] lg:overflow-y-auto lg:overscroll-contain lg:pr-2 lg:[scrollbar-color:rgba(112,79,70,0.28)_transparent] lg:[scrollbar-width:thin]"
            data-service-scroll-container="true"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:gap-5">
              {serviceCategories.map((service) => (
                <ServiceCategoryCard key={service.name} service={service} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
