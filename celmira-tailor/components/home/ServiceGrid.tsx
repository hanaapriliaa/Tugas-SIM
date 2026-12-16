import Link from "next/link";
import { ServiceCategoryCard } from "@/components/home/ServiceCategoryCard";
import { ArrowRight } from "@/components/ui/icons";
import { serviceCategories } from "@/lib/services";

export function ServiceGrid() {
  const leftCategories = serviceCategories.slice(0, 2);
  const rightCategories = serviceCategories.slice(2);

  return (
    <section
      aria-labelledby="layanan-title"
      className="bg-cream/35 py-16 sm:py-20 lg:py-24"
      id="layanan"
    >
      <div className="shell">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 lg:items-start lg:gap-8 xl:gap-10">
          {/* Kolom kiri — Pengantar Editorial + 2 Kartu Pertama (Kebaya & Gamis) */}
          <div className="flex flex-col gap-5">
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

            {/* 2 Kartu Kategori Pertama (01 Kebaya & 02 Gamis) */}
            <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2 lg:gap-3.5">
              {leftCategories.map((service) => (
                <ServiceCategoryCard key={service.name} service={service} />
              ))}
            </div>
          </div>

          {/* Kolom kanan — Grid Statis 2 kolom × 3 baris (6 kategori sisanya: 03–08) */}
          <div
            aria-label="Daftar kategori layanan"
            className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:gap-3.5"
          >
            {rightCategories.map((service) => (
              <ServiceCategoryCard key={service.name} service={service} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
