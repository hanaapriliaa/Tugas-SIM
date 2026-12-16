import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "@/components/ui/icons";
import { site } from "@/lib/site";

export function AboutService() {
  return (
    <section
      aria-labelledby="tentang-title"
      className="border-y border-cocoa/10 bg-cream/50"
      id="tentang"
    >
      <div className="shell grid gap-12 py-20 sm:py-24 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:items-start lg:gap-16 lg:py-28 xl:gap-20">
        {/* Kolom kiri — PRODUKSI CELMIRA */}
        <div className="order-2 lg:order-1">
          <div className="relative">
            <div className="rounded-[1.75rem] border border-cocoa/12 bg-ivory p-7 sm:p-9">
              <p className="text-[0.625rem] font-semibold uppercase tracking-[0.26em] text-cocoa">
                Tentang Kami
              </p>
              <h3 className="mt-4 text-balance font-[family-name:var(--font-display)] text-[1.75rem] leading-[1.18] text-espresso sm:text-[2.1rem]">
                Standar butik dalam setiap produksi.
              </h3>
              <p className="mt-2.5 font-[family-name:var(--font-display)] text-[1.1rem] italic leading-[1.42] text-cocoa sm:text-[1.2rem]">
                Berawal dari hijab, berkembang untuk berbagai kebutuhan busana.
              </p>
              <div className="mt-5 space-y-3.5 text-[0.9375rem] leading-[1.8] text-muted">
                <p>
                  Celmira Boutique memulai perjalanannya dengan memproduksi hijab sendiri. Sejak
                  awal, kami percaya bahwa kualitas bukan sekadar slogan, melainkan sesuatu yang
                  dibangun melalui ketelitian dalam setiap proses produksi.
                </p>
                <p>
                  Pada produk hijab, kain dipotong satu per satu dengan memperhitungkan ukuran
                  akhir, termasuk kampuh jahitan. Perhatian terhadap ukuran, bentuk, sisi, sudut, dan
                  kerapian finishing menjadi standar yang terus kami jaga.
                </p>
                <p>
                  Seiring perkembangannya, Celmira memperluas produksi ke berbagai kebutuhan busana
                  melalui layanan jahit dan custom. Prinsip yang sama tetap kami bawa: setiap
                  pengerjaan dilakukan dengan memperhatikan detail, ketepatan ukuran, dan kualitas
                  hasil akhir.
                </p>
                <p>
                  Bagi kami, busana yang baik tidak harus selalu mahal. Kami ingin menghadirkan
                  produk yang terasa istimewa melalui proses produksi yang teliti, tanpa
                  meninggalkan komitmen untuk menjaga harga tetap terjangkau.
                </p>
              </div>
            </div>
            <div
              aria-hidden="true"
              className="absolute -bottom-4 -right-3 hidden h-24 w-24 rounded-br-[1.75rem] border-b border-r border-cocoa/20 sm:block"
            />
          </div>
        </div>

        {/* Kolom kanan — LAYANAN TERSEDIA (Offline & Online) */}
        <div className="order-1 flex flex-col gap-6 lg:order-2">
          <div className="flex flex-col gap-3">
            <p className="eyebrow">LAYANAN TERSEDIA</p>
            <h2
              className="text-balance font-[family-name:var(--font-display)] text-[2rem] leading-[1.15] text-espresso sm:text-[2.5rem]"
              id="tentang-title"
            >
              Dekat atau jauh, tetap bisa custom.
            </h2>
          </div>

          <div className="flex flex-col gap-5">
            {/* Kartu 01 — Offline (Soft Blush Pink) */}
            <article className="flex flex-col gap-5 rounded-[1.5rem] border border-[#594039]/12 bg-[#F0D5D2] p-6 text-[#594039] shadow-[0_14px_32px_-24px_rgba(89,64,57,0.3)] sm:p-7">
              <div className="flex flex-col gap-3.5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#594039]/28 bg-[#FFF9F5]/55 text-[0.6875rem] font-semibold tracking-[0.12em] text-[#594039]">
                  01
                </span>
                <h3 className="font-[family-name:var(--font-display)] text-[1.35rem] leading-snug text-[#594039]">
                  Jika Anda dekat dengan toko
                </h3>
                <p className="text-[0.875rem] leading-[1.75] text-[#594039]/85">
                  Datang langsung ke offline store Celmira Boutique. Anda dapat berkonsultasi,
                  melihat bahan, membawa referensi model, dan melakukan pengukuran langsung agar
                  hasil lebih optimal.
                </p>
              </div>

              <div className="pt-1">
                <a
                  className="group inline-flex w-fit items-center gap-2 rounded-full border border-[#594039]/30 bg-[#FFF9F5]/55 px-4 py-2 text-[0.625rem] font-medium uppercase tracking-[0.14em] text-[#594039] transition-all duration-200 ease-out hover:border-[#594039] hover:bg-[#594039] hover:text-[#FFF9F5] active:scale-[0.97]"
                  href={site.location.mapsUrl}
                  rel="noreferrer"
                  target="_blank"
                >
                  LIHAT LOKASI TOKO
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </a>
              </div>
            </article>

            {/* Kartu 02 — Online (Warm Sand Taupe) */}
            <article className="flex flex-col gap-5 rounded-[1.5rem] border border-[#594039]/14 bg-[#D6BCB0] p-6 text-[#594039] shadow-[0_14px_32px_-24px_rgba(89,64,57,0.3)] sm:p-7">
              <div className="flex flex-col gap-3.5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#594039]/28 bg-[#FFF9F5]/55 text-[0.6875rem] font-semibold tracking-[0.12em] text-[#594039]">
                  02
                </span>
                <h3 className="font-[family-name:var(--font-display)] text-[1.35rem] leading-snug text-[#594039]">
                  Jika Anda berada di luar kota
                </h3>
                <p className="text-[0.875rem] leading-[1.75] text-[#594039]/85">
                  Anda dapat mengirimkan baju yang ukurannya paling pas dan nyaman sebagai acuan.
                  Tim kami dapat mereplikasi ukuran tersebut untuk membantu mendapatkan hasil yang
                  lebih akurat dibanding hanya mengandalkan perkiraan ukuran.
                </p>
              </div>

              <div className="pt-1">
                <Link
                  className="group inline-flex w-fit items-center gap-2 rounded-full border border-[#594039]/30 bg-[#FFF9F5]/55 px-4 py-2 text-[0.625rem] font-medium uppercase tracking-[0.14em] text-[#594039] transition-all duration-200 ease-out hover:border-[#594039] hover:bg-[#594039] hover:text-[#FFF9F5] active:scale-[0.97]"
                  href="/chat"
                >
                  KONSULTASI PENGIRIMAN BAJU CONTOH
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
              </div>
            </article>
          </div>
        </div>
      </div>
    </section>
  );
}
