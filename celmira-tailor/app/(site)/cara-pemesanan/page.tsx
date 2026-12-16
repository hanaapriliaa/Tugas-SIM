import type { Metadata } from "next";
import Link from "next/link";
import { OrderingStepGuide } from "@/components/cara-pemesanan/OrderingStepGuide";
import { PageIntro } from "@/components/ui/PageIntro";
import { ArrowUpRight } from "@/components/ui/icons";
import { PRODUCTION_STAGES } from "@/lib/order-tracking";

export const metadata: Metadata = {
  title: "Cara Pemesanan",
  description:
    "Panduan lengkap pemesanan jahit custom di Celmira Tailor: penawaran harga, DP 50%, 10 tahap produksi, hingga pelunasan.",
};

export default function CaraPemesananPage() {
  return (
    <div>
      <PageIntro
        description={
          <>
            <strong className="font-bold">Yuk, ikuti langkah pemesanan berikut</strong> agar kami
            bisa segera mulai mengerjakan busana yang kamu inginkan.
          </>
        }
        descriptionClassName="max-w-xl text-pretty text-sm leading-relaxed text-muted sm:text-[0.95rem]"
        eyebrow="Cara Pemesanan"
        showExternalHelp={false}
        status=""
        title={
          <>
            <span className="block">Sudah ada gambaran busana</span>
            <span className="block">yang ingin kamu buat?</span>
          </>
        }
        titleClassName="max-w-3xl text-[2.2rem] leading-[1.1] sm:text-[2.9rem]"
      />

      <div className="shell space-y-16 pb-20">
        {/* Modern Step-by-Step Ordering Guide — 6 Tahap Pemesanan */}
        <section
          aria-labelledby="langkah-pemesanan-heading"
          className="scroll-mt-24 focus:outline-none"
          id="alur"
          tabIndex={-1}
        >
          <OrderingStepGuide />
        </section>

        {/* Penting untuk Diperhatikan — Syarat & Ketentuan Pemesanan */}
        <section
          className="scroll-mt-24 rounded-[1.75rem] border border-cocoa/14 bg-cream/45 p-6 focus:outline-none sm:p-9"
          id="ketentuan"
          tabIndex={-1}
        >
          <p className="eyebrow">PENTING UNTUK DIPERHATIKAN</p>
          <h2 className="mt-1 font-[family-name:var(--font-display)] text-2xl text-espresso sm:text-3xl">
            Syarat &amp; Ketentuan Pemesanan
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-[1.85] text-muted sm:text-[0.95rem]">
            Sebelum melanjutkan pemesanan, setiap pelanggan wajib membaca dan memahami Syarat &amp;
            Ketentuan layanan jahit custom Celmira Boutique. Dengan mengajukan pesanan, pelanggan
            dianggap telah menyetujui seluruh ketentuan yang berlaku.
          </p>
          <div className="mt-6">
            <Link
              className="group inline-flex w-fit items-center gap-2 rounded-full border border-cocoa/25 bg-ivory px-5 py-2.5 text-[0.6875rem] font-medium uppercase tracking-[0.14em] text-espresso transition-all duration-200 hover:border-espresso hover:bg-espresso hover:text-ivory active:scale-[0.97]"
              href="/syarat-ketentuan"
            >
              BACA SYARAT &amp; KETENTUAN
              <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
          </div>
        </section>

        {/* 10 Tahap Produksi */}
        <section aria-labelledby="sepuluh-tahap-heading">
          <p className="eyebrow">Transparansi Produksi</p>
          <h2
            className="mt-1 font-[family-name:var(--font-display)] text-2xl text-espresso sm:text-3xl"
            id="sepuluh-tahap-heading"
          >
            10 tahap produksi Celmira Tailor
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            Setiap pesanan yang telah diverifikasi pembayarannya akan melewati tahapan berikut yang
            dapat dipantau secara real-time di halaman Lacak Pesanan.
          </p>

          <ol className="mt-6 grid gap-3 sm:grid-cols-2">
            {PRODUCTION_STAGES.map((stage) => (
              <li
                className="flex items-start gap-3.5 rounded-2xl border border-cocoa/12 bg-ivory p-4"
                key={stage.id}
              >
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-cream font-mono text-xs font-semibold text-cocoa">
                  {String(stage.step).padStart(2, "0")}
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-espresso">{stage.label}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted">{stage.description}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}
