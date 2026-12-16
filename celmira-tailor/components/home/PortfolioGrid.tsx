"use client";

import Image from "next/image";
import { useRef, useState, type TouchEvent } from "react";
import { portfolioItems, type PortfolioItem } from "@/lib/portfolio";
import { SectionHeading } from "@/components/ui/SectionHeading";

function splitPortfolioIntoTwoCarousels(items: PortfolioItem[]): [PortfolioItem[], PortfolioItem[]] {
  if (items.length === 0) return [[], []];
  if (items.length === 1) return [[items[0]], []];

  const left: PortfolioItem[] = [items[0]];
  const right: PortfolioItem[] = [items[1]];

  const remaining = items.slice(2);
  remaining.forEach((item, idx) => {
    if (idx % 2 === 0) {
      left.push(item);
    } else {
      right.push(item);
    }
  });

  return [left, right];
}

function ChevronLeftIcon() {
  return (
    <svg
      aria-hidden="true"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.6}
      viewBox="0 0 24 24"
    >
      <path d="M15 18l-6-6 6-6" />
    </svg>
  );
}

function ChevronRightIcon() {
  return (
    <svg
      aria-hidden="true"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.6}
      viewBox="0 0 24 24"
    >
      <path d="M9 18l6-6-6-6" />
    </svg>
  );
}

function PortfolioCarousel({
  items,
  carouselLabel,
  carouselId,
}: {
  items: PortfolioItem[];
  carouselLabel: string;
  carouselId: string;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);

  if (items.length === 0) return null;

  const total = items.length;
  const activeItem = items[activeIndex] ?? items[0];

  const goPrev = () => {
    setActiveIndex((prev) => (prev - 1 + total) % total);
  };

  const goNext = () => {
    setActiveIndex((prev) => (prev + 1) % total);
  };

  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    const touch = event.touches[0];
    if (!touch) return;
    touchStartXRef.current = touch.clientX;
    touchStartYRef.current = touch.clientY;
  };

  const handleTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    if (touchStartXRef.current === null || touchStartYRef.current === null) return;
    const touch = event.changedTouches[0];
    if (!touch) return;

    const deltaX = touch.clientX - touchStartXRef.current;
    const deltaY = touch.clientY - touchStartYRef.current;

    touchStartXRef.current = null;
    touchStartYRef.current = null;

    if (Math.abs(deltaX) > 40 && Math.abs(deltaX) > Math.abs(deltaY)) {
      if (deltaX < 0) {
        goNext();
      } else {
        goPrev();
      }
    }
  };

  return (
    <figure
      aria-label={carouselLabel}
      aria-roledescription="carousel"
      className="group flex flex-col gap-5"
      data-carousel-id={carouselId}
      data-active-index={activeIndex}
      data-total-slides={total}
    >
      <div
        className="group/frame relative aspect-[4/5] w-full overflow-hidden rounded-[1.5rem] bg-sand/50 ring-1 ring-[#E8D7C5] shadow-[0_0_16px_-2px_rgba(232,215,197,0.75),0_10px_28px_-18px_rgba(89,64,57,0.3)] transition-all duration-300 ease-out hover:ring-[#FFF9F5] hover:shadow-[0_0_26px_2px_rgba(232,215,197,0.95),0_0_10px_rgba(255,249,245,0.85),0_14px_32px_-16px_rgba(89,64,57,0.32)]"
        onTouchEnd={handleTouchEnd}
        onTouchStart={handleTouchStart}
      >
        {/* Edge glow highlight (champagne / ivory) di sepanjang tepi & sudut kotak */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[5] rounded-[1.5rem] ring-[1.5px] ring-inset ring-[#FFF9F5]/80 shadow-[inset_0_0_18px_rgba(255,249,245,0.35)] transition-all duration-300 ease-out group-hover/frame:ring-[#FFF9F5] group-hover/frame:shadow-[inset_0_0_28px_rgba(255,249,245,0.55)]"
        />
        <div
          className="flex h-full w-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{ transform: `translate3d(-${activeIndex * 100}%, 0, 0)` }}
        >
          {items.map((item) => (
            <div className="relative h-full w-full shrink-0" key={item.src}>
              <Image
                alt={item.alt}
                className="h-full w-full select-none object-cover object-center"
                draggable={false}
                height={item.height}
                sizes="(min-width: 768px) 46vw, 92vw"
                src={item.src}
                width={item.width}
              />
            </div>
          ))}
        </div>

        {total > 1 ? (
          <>
            <button
              aria-label={`Foto sebelumnya pada ${carouselLabel}`}
              className="absolute left-3 top-1/2 z-10 inline-flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-ivory/45 bg-espresso/22 text-ivory shadow-[0_2px_10px_rgba(59,43,37,0.16)] backdrop-blur-md transition-all duration-200 ease-out hover:border-ivory/75 hover:bg-espresso/40 hover:shadow-[0_4px_14px_rgba(59,43,37,0.24)] active:scale-90 active:bg-espresso/55 active:shadow-[0_1px_4px_rgba(59,43,37,0.2)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ivory"
              onClick={goPrev}
              type="button"
            >
              <ChevronLeftIcon />
            </button>

            <button
              aria-label={`Foto berikutnya pada ${carouselLabel}`}
              className="absolute right-3 top-1/2 z-10 inline-flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-ivory/45 bg-espresso/22 text-ivory shadow-[0_2px_10px_rgba(59,43,37,0.16)] backdrop-blur-md transition-all duration-200 ease-out hover:border-ivory/75 hover:bg-espresso/40 hover:shadow-[0_4px_14px_rgba(59,43,37,0.24)] active:scale-90 active:bg-espresso/55 active:shadow-[0_1px_4px_rgba(59,43,37,0.2)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ivory"
              onClick={goNext}
              type="button"
            >
              <ChevronRightIcon />
            </button>

            <div
              aria-label={`Indikator slide ${carouselLabel}`}
              className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-espresso/30 px-2.5 py-1.5 backdrop-blur-[2px]"
            >
              {items.map((item, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    aria-current={isActive ? "true" : undefined}
                    aria-label={`Lihat foto ${idx + 1}: ${item.title}`}
                    className={`h-1.5 cursor-pointer rounded-full transition-all duration-300 ${
                      isActive ? "w-4 bg-ivory" : "w-1.5 bg-ivory/55 hover:bg-ivory/85"
                    }`}
                    key={item.src}
                    onClick={() => setActiveIndex(idx)}
                    type="button"
                  />
                );
              })}
            </div>
          </>
        ) : null}
      </div>

      <figcaption className="flex flex-col gap-1.5">
        <div className="flex items-baseline justify-between gap-4">
          <h3 className="text-[1.15rem] text-espresso">{activeItem.title}</h3>
          <span className="shrink-0 text-[0.5625rem] uppercase tracking-[0.18em] text-cocoa/70">
            {activeIndex + 1}/{total} · Celmira Boutique
          </span>
        </div>
        <p className="max-w-md text-sm leading-[1.75] text-muted">{activeItem.caption}</p>
      </figcaption>
    </figure>
  );
}

export function PortfolioGrid() {
  const [leftItems, rightItems] = splitPortfolioIntoTwoCarousels(portfolioItems);

  return (
    <section
      aria-labelledby="portofolio-title"
      className="border-y border-cocoa/10 bg-cream/45"
      id="portofolio"
    >
      <div className="shell py-20 sm:py-24 lg:py-28">
        <div className="flex flex-col gap-3">
          <SectionHeading
            description="Lihat berbagai hasil jahitan dan pengerjaan busana Celmira Boutique yang telah kami dokumentasikan sebagai gambaran kualitas dan ketelitian dalam setiap proses."
            descriptionClassName="max-w-xl text-balance lg:max-w-[700px]"
            eyebrow="Portofolio"
            title={<span id="portofolio-title">Karya yang berbicara melalui setiap detail.</span>}
          />
          <p className="max-w-xl text-xs leading-relaxed text-muted/85">
            Seluruh foto yang ditampilkan merupakan dokumentasi hasil pengerjaan Celmira Boutique.
          </p>
        </div>

        <div className="mt-12 grid items-start gap-8 md:grid-cols-2 lg:gap-10">
          <PortfolioCarousel
            carouselId="portfolio-left"
            carouselLabel="Kolase Portofolio Kiri"
            items={leftItems}
          />
          <PortfolioCarousel
            carouselId="portfolio-right"
            carouselLabel="Kolase Portofolio Kanan"
            items={rightItems}
          />
        </div>
      </div>
    </section>
  );
}
