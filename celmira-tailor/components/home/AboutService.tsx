import Link from "next/link";
import { ArrowRight, CheckIcon } from "@/components/ui/icons";
import { site } from "@/lib/site";

const facts = [
  "Desain dan model dibicarakan sebelum pengerjaan dimulai.",
  "Bahan dan warna dipilih sesuai kebutuhan pemakaian.",
  "Ukuran badan diambil langsung atau direplikasi dari baju contoh.",
  "Detail finishing disesuaikan dengan karakter busana.",
];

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

        {/* Kolom kanan — TENTANG KAMI (konten asli dipulihkan) */}
        <div className="order-1 flex flex-col gap-7 lg:order-2">
          <div className="flex flex-col gap-3">
            <p className="eyebrow">TENTANG KAMI</p>
            <h2
              className="text-balance font-[family-name:var(--font-display)] text-[2rem] leading-[1.15] text-espresso sm:text-[2.5rem]"
              id="tentang-title"
            >
              Standar butik dalam setiap produksi.
            </h2>
            <p className="font-[family-name:var(--font-display)] text-[1.15rem] italic leading-[1.4] text-cocoa sm:text-[1.28rem]">
              Berawal dari hijab, berkembang untuk berbagai kebutuhan busana.
            </p>
            <p className="mt-1 max-w-xl text-pretty text-[0.9375rem] leading-[1.8] text-muted">
              Anda tidak memilih dari ukuran standar. Setiap pesanan disusun dari kebutuhan Anda
              sendiri — dari potongan, bahan, warna, sampai ukuran badan.
            </p>
          </div>

          <ul className="mt-2 flex flex-col divide-y divide-cocoa/10 border-y border-cocoa/10">
            {facts.map((fact) => (
              <li className="flex items-start gap-3 py-4" key={fact}>
                <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-cocoa" />
                <span className="text-[0.9375rem] leading-relaxed text-muted">{fact}</span>
              </li>
            ))}
          </ul>

          <p className="text-sm leading-relaxed text-muted">
            Untuk pelanggan yang berada jauh dari {site.location.region.split(",")[0]}, ukuran dapat
            direplikasi dari baju yang paling nyaman dipakai. Detail teknisnya akan dikonfirmasi
            bersama tim produksi.
          </p>

          <div className="flex flex-wrap items-center gap-5 pt-1">
            <Link className="link-underline" href="/tentang-kami">
              Selengkapnya tentang kami
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link className="link-underline" href="/kontak">
              Lokasi &amp; kontak
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
