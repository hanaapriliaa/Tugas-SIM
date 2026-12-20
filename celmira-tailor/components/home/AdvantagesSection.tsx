"use client";

import { useState } from "react";
import { ArrowUpRight, FileTextIcon } from "@/components/ui/icons";

type AdvantageCard = {
  title: string;
  description: string;
  icon: "precision" | "consultation" | "production";
};

const advantageCards: AdvantageCard[] = [
  {
    title: "Ukuran lebih presisi",
    description:
      "Untuk pelanggan dekat, pengukuran dapat dilakukan langsung. Untuk pelanggan jauh, kami dapat mereplikasi ukuran dari baju contoh yang paling nyaman dipakai.",
    icon: "precision",
  },
  {
    title: "Bisa konsultasi model",
    description:
      "Diskusikan kebutuhan, model, detail, bahan, serta konteks pemakaian sebelum pengerjaan dimulai.",
    icon: "consultation",
  },
  {
    title: "Dikerjakan tim produksi kami",
    description:
      "Pengerjaan tidak dilempar sebagai layanan yang terpisah dari butik. Ini adalah bagian dari kemampuan produksi Celmira sendiri.",
    icon: "production",
  },
];

function BagIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.4}
      viewBox="0 0 24 24"
    >
      <path d="M5 8h14l1 12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1L5 8Z" />
      <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
    </svg>
  );
}

function AdvantageIcon({ icon, className }: { icon: AdvantageCard["icon"]; className?: string }) {
  if (icon === "precision") return <ArrowUpRight className={className} />;
  if (icon === "consultation") return <FileTextIcon className={className} />;
  return <BagIcon className={className} />;
}

export function AdvantagesSection() {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  return (
    <section aria-labelledby="keunggulan-title" className="bg-cream/45 py-16 sm:py-20 lg:py-24">
      <div className="shell">
        <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
          <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.28em] text-cocoa/90">
            KENAPA MENJAHIT DI CELMIRA
          </p>
          <h2
            className="mt-4 max-w-[20ch] text-balance text-[2rem] leading-[1.14] text-espresso sm:text-[2.55rem] lg:text-[3rem]"
            id="keunggulan-title"
          >
            Ukuran yang pas dimulai dari proses yang teliti.
          </h2>
          <p className="mt-5 max-w-2xl text-pretty text-[0.95rem] leading-[1.85] text-muted sm:text-[1rem]">
            Presisi ukuran adalah salah satu hal yang kami jaga dalam produksi. Prinsip yang sama kami
            terapkan saat menerima pesanan custom.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-4 sm:mt-12 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
          {advantageCards.map((card, index) => {
            const isActive = activeIndex === index;

            return (
              <article
                className={[
                  "group relative flex h-full min-w-0 flex-col gap-5 rounded-2xl bg-white p-5 shadow-[0_18px_38px_-30px_rgba(59,43,37,0.5)] ring-1 ring-cocoa/10 transition-[transform,box-shadow,background-color,color] duration-300 ease-[var(--ease-soft)] hover:-translate-y-0.5 data-[active=true]:-translate-y-1 data-[active=true]:scale-[1.015] data-[active=true]:bg-ivory data-[active=true]:shadow-[0_26px_52px_-26px_rgba(59,43,37,0.38)] data-[active=true]:ring-2 data-[active=true]:ring-cocoa/20 sm:p-6 lg:p-7",
                  index === advantageCards.length - 1 ? "sm:col-span-2 xl:col-span-1" : "",
                ].join(" ")}
                data-active={isActive ? "true" : "false"}
                key={card.title}
              >
                <button
                  aria-label={`Tandai aktif: ${card.title}`}
                  aria-pressed={isActive}
                  className="absolute inset-0 z-10 cursor-pointer rounded-2xl"
                  onClick={() => setActiveIndex((current) => (current === index ? null : index))}
                  type="button"
                />
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-cream/80 text-espresso transition-[background-color,scale] duration-300 ease-[var(--ease-soft)] group-hover:scale-105 group-hover:bg-cream group-data-[active=true]:scale-105 group-data-[active=true]:bg-cream">
                  <AdvantageIcon
                    className="h-[1.15rem] w-[1.15rem] transition-[scale,rotate] duration-300 ease-[var(--ease-soft)] group-data-[active=true]:scale-110 group-data-[active=true]:-rotate-6"
                    icon={card.icon}
                  />
                </span>
                <div className="flex flex-col gap-2.5">
                  <h3 className="font-sans text-[1.0625rem] font-semibold leading-snug tracking-[-0.01em] text-espresso">
                    {card.title}
                  </h3>
                  <p className="text-[0.9rem] leading-[1.8] text-muted">{card.description}</p>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
