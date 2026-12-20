"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "@/components/ui/icons";

function StepIcon({ step }: { step: string }) {
  const cls = "h-4 w-4 text-cocoa";
  switch (step) {
    case "01":
      return (
        <svg aria-hidden="true" className={cls} fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
          <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" strokeLinecap="round" />
          <rect height="4" rx="1" width="6" x="9" y="3" />
          <path d="M9 12h6M9 16h4" strokeLinecap="round" />
        </svg>
      );
    case "02":
      return (
        <svg aria-hidden="true" className={cls} fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" strokeLinecap="round" />
        </svg>
      );
    case "03":
      return (
        <svg aria-hidden="true" className={cls} fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
          <rect height="14" rx="2.5" width="18" x="3" y="5" />
          <path d="M3 10h18M7 15h4" strokeLinecap="round" />
        </svg>
      );
    case "04":
      return (
        <svg aria-hidden="true" className={cls} fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
          <path d="M14.5 4.5 19.5 9.5 8.5 20.5H3.5v-5L14.5 4.5Z" strokeLinejoin="round" />
          <path d="m12 7 5 5" strokeLinecap="round" />
        </svg>
      );
    case "05":
      return (
        <svg aria-hidden="true" className={cls} fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="9" />
          <path d="m8.5 12.5 2.3 2.3 4.7-5.3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    default:
      return (
        <svg aria-hidden="true" className={cls} fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
          <path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5v-9Z" strokeLinejoin="round" />
          <path d="M3 7.5 12 12l9-4.5M12 12v9" strokeLinejoin="round" />
        </svg>
      );
  }
}

type GuideStep = {
  number: string;
  title: string;
  description: string;
  bullets?: string[];
  closing?: string;
  badge?: string;
  showStartCta?: boolean;
  showDeliveryOptions?: boolean;
};

const ORDERING_STEPS: GuideStep[] = [
  {
    number: "01",
    title: "Mulai Pemesanan",
    description:
      "Buka halaman Mulai Pemesanan, kemudian lengkapi formulir secara berurutan melalui:",
    bullets: ["Kategori & Desain", "Detail Desain", "Ukuran", "Identitas"],
    closing:
      "Setelah semua informasi terisi, periksa kembali detail pesanan, lakukan verifikasi, lalu ajukan pemesanan.",
    showStartCta: true,
  },
  {
    number: "02",
    title: "Menunggu Peninjauan Admin",
    description:
      "Admin akan meninjau detail pesanan yang telah diajukan dan menentukan harga sesuai desain serta kebutuhan pengerjaan. Setelah peninjauan selesai, total harga akan ditampilkan kepada pemesan.",
  },
  {
    number: "03",
    title: "Konfirmasi dan Pembayaran DP",
    description:
      "Setelah total harga tersedia, pemesan dapat meninjau penawaran dan melakukan pembayaran uang muka (DP) sebesar 50% dari total harga sebagai konfirmasi pesanan.",
    badge: "DP 50%",
  },
  {
    number: "04",
    title: "Proses Pengerjaan",
    description:
      "Setelah pembayaran DP dikonfirmasi oleh admin, pesanan akan masuk ke tahap pengerjaan. Pemesan dapat menunggu hingga busana selesai diproduksi.",
  },
  {
    number: "05",
    title: "Pelunasan Pembayaran",
    description:
      "Setelah proses pengerjaan selesai, pemesan melakukan pelunasan sisa pembayaran sebesar 50% dari total harga pesanan.",
  },
  {
    number: "06",
    title: "Pengiriman atau Pengambilan Pesanan",
    description:
      "Setelah pelunasan dikonfirmasi, busana siap diterima. Pemesan dapat mengambil langsung di butik atau menunggu pengiriman sesuai pilihan layanan yang ditentukan saat pemesanan.",
    showDeliveryOptions: true,
  },
];

export function OrderingStepGuide() {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);

  function syncScrollState() {
    const el = trackRef.current;
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    setCanPrev(el.scrollLeft > 8);
    setCanNext(el.scrollLeft < maxScroll - 8);

    const firstCard = el.querySelector<HTMLElement>("[data-step-card]");
    const stepWidth = firstCard ? firstCard.offsetWidth + 16 : 360;
    const idx = Math.min(
      ORDERING_STEPS.length - 1,
      Math.max(0, Math.round(el.scrollLeft / stepWidth))
    );
    setActiveIndex(idx);
  }

  useEffect(() => {
    syncScrollState();
    window.addEventListener("resize", syncScrollState);
    return () => window.removeEventListener("resize", syncScrollState);
  }, []);

  function scrollByCard(direction: -1 | 1) {
    const el = trackRef.current;
    if (!el) return;
    const firstCard = el.querySelector<HTMLElement>("[data-step-card]");
    const stepWidth = firstCard ? firstCard.offsetWidth + 16 : 360;
    el.scrollBy({ left: direction * stepWidth, behavior: "smooth" });
  }

  function scrollToIndex(index: number) {
    const el = trackRef.current;
    if (!el) return;
    const cards = el.querySelectorAll<HTMLElement>("[data-step-card]");
    const target = cards[index];
    if (target) {
      el.scrollTo({ left: target.offsetLeft, behavior: "smooth" });
    }
  }

  return (
    <div className="w-full">
      {/* Header & tombol navigasi carousel */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <p className="eyebrow">Alur Pemesanan</p>
          <h2
            className="font-[family-name:var(--font-display)] text-2xl text-espresso sm:text-[1.75rem]"
            id="langkah-pemesanan-heading"
          >
            Enam Tahap Menuju Busana yang Kamu Inginkan.
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <button
            aria-label="Geser ke langkah sebelumnya"
            className={`inline-flex h-9 w-9 items-center justify-center rounded-full border transition-all duration-200 ${
              canPrev
                ? "border-cocoa/25 bg-ivory text-espresso hover:border-cocoa hover:bg-cream active:scale-[0.94]"
                : "cursor-not-allowed border-cocoa/12 bg-ivory/50 text-cocoa/30"
            }`}
            disabled={!canPrev}
            onClick={() => scrollByCard(-1)}
            type="button"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            aria-label="Geser ke langkah selanjutnya"
            className={`inline-flex h-9 w-9 items-center justify-center rounded-full border transition-all duration-200 ${
              canNext
                ? "border-cocoa/25 bg-ivory text-espresso hover:border-cocoa hover:bg-cream active:scale-[0.94]"
                : "cursor-not-allowed border-cocoa/12 bg-ivory/50 text-cocoa/30"
            }`}
            disabled={!canNext}
            onClick={() => scrollByCard(1)}
            type="button"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Track carousel horizontal */}
      <div
        aria-label="Carousel 6 tahapan pemesanan"
        className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        onScroll={syncScrollState}
        ref={trackRef}
        role="region"
        tabIndex={0}
      >
        {ORDERING_STEPS.map((step) => (
          <article
            className="flex w-[86%] shrink-0 snap-start flex-col rounded-[1.2rem] border border-cocoa/14 bg-ivory p-4 shadow-[0_10px_26px_-22px_rgba(89,64,57,0.3)] transition-colors duration-200 hover:border-cocoa/25 sm:w-[350px] sm:px-5 sm:py-5 lg:w-[370px]"
            data-step-card
            key={step.number}
          >
            {/* Baris ikon, label tahap, dan badge penekanan */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-full border border-cocoa/12 bg-cream/90">
                  <StepIcon step={step.number} />
                </span>
                <span className="text-[0.625rem] font-semibold uppercase tracking-[0.18em] text-cocoa/75">
                  Tahap {step.number}
                </span>
              </div>

              {step.badge ? (
                <span className="rounded-full border border-[#C9878D]/35 bg-[#F0D5D2]/55 px-2.5 py-0.5 text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-espresso">
                  {step.badge}
                </span>
              ) : null}
            </div>

            <h3 className="mt-2.5 font-[family-name:var(--font-display)] text-[1.25rem] leading-snug text-espresso sm:text-[1.4rem]">
              {step.title}
            </h3>

            <p className="mt-1.5 text-[0.875rem] leading-[1.72] text-muted sm:text-[0.9rem]">
              {step.description}
            </p>

            {/* Sub-langkah Tahap 01 */}
            {step.bullets ? (
              <ul className="mt-3 grid grid-cols-2 gap-2">
                {step.bullets.map((item, idx) => (
                  <li
                    className="flex items-center gap-2 rounded-xl border border-cocoa/12 bg-cream/45 px-2.5 py-2 text-[0.78rem] font-medium text-espresso"
                    key={item}
                  >
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F0D5D2]/75 text-[0.625rem] font-semibold text-espresso">
                      {idx + 1}
                    </span>
                    <span className="truncate">{item}</span>
                  </li>
                ))}
              </ul>
            ) : null}

            {step.closing ? (
              <p className="mt-3 text-[0.85rem] leading-[1.7] text-muted">
                {step.closing}
              </p>
            ) : null}

            {/* Tombol CTA Tahap 01 */}
            {step.showStartCta ? (
              <div className="mt-auto pt-4">
                <Link
                  className="group inline-flex items-center gap-2 rounded-full bg-espresso px-4 py-2 text-[0.65rem] font-medium uppercase tracking-[0.14em] text-ivory transition-all duration-200 hover:bg-cocoa active:scale-[0.97]"
                  href="/orders"
                >
                  MULAI PEMESANAN
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
              </div>
            ) : null}

            {/* Dua opsi sederhana Tahap 06 */}
            {step.showDeliveryOptions ? (
              <div className="mt-auto grid gap-2 pt-4">
                <div className="flex items-center gap-2.5 rounded-xl border border-cocoa/12 bg-cream/45 px-3 py-2.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F0D5D2]/65 text-espresso">
                    <svg aria-hidden="true" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
                      <path d="M3 10.5 12 4l9 6.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-9.5Z" strokeLinejoin="round" />
                      <path d="M9 21v-6h6v6" strokeLinejoin="round" />
                    </svg>
                  </span>
                  <div className="min-w-0">
                    <p className="text-[0.78rem] font-semibold text-espresso">
                      Pengambilan di Butik
                    </p>
                    <p className="text-[0.7rem] text-muted">
                      Ambil langsung di toko Celmira
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 rounded-xl border border-cocoa/12 bg-cream/45 px-3 py-2.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#D6BCB0]/55 text-espresso">
                    <svg aria-hidden="true" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
                      <path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5v-9Z" strokeLinejoin="round" />
                      <path d="M3 7.5 12 12l9-4.5M12 12v9" strokeLinejoin="round" />
                    </svg>
                  </span>
                  <div className="min-w-0">
                    <p className="text-[0.78rem] font-semibold text-espresso">
                      Pengiriman
                    </p>
                    <p className="text-[0.7rem] text-muted">
                      Dikirim sesuai pilihan layanan
                    </p>
                  </div>
                </div>
              </div>
            ) : null}
          </article>
        ))}
      </div>

      {/* Indikator posisi slide minimalis */}
      <div className="mt-4 flex items-center justify-center gap-1.5" role="tablist">
        {ORDERING_STEPS.map((step, idx) => {
          const active = idx === activeIndex;
          return (
            <button
              aria-label={`Ke Tahap ${step.number}: ${step.title}`}
              aria-selected={active}
              className={`h-1.5 rounded-full transition-all duration-200 ${
                active ? "w-5 bg-espresso" : "w-1.5 bg-cocoa/25 hover:bg-cocoa/50"
              }`}
              key={step.number}
              onClick={() => scrollToIndex(idx)}
              role="tab"
              type="button"
            />
          );
        })}
      </div>
    </div>
  );
}
