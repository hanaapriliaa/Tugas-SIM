"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type PublicBanner = {
  id: string;
  imageUrl: string;
  altText: string;
  linkPath: string | null;
};

export function HeroBanner() {
  const [banners, setBanners] = useState<PublicBanner[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const trackRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch("/api/site/banners");
        if (!res.ok) return;
        const data = (await res.json()) as { banners?: PublicBanner[] };
        if (!cancelled && Array.isArray(data.banners)) {
          setBanners(data.banners);
        }
      } catch {
        // Gagal load: sembunyikan section tanpa pesan error
      } finally {
        if (!cancelled) setLoaded(true);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (banners.length <= 1 || isPaused) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => {
        const next = (prev + 1) % banners.length;
        trackRef.current?.scrollTo({
          left: next * (trackRef.current?.clientWidth ?? 0),
          behavior: "smooth",
        });
        return next;
      });
    }, 5000);

    return () => window.clearInterval(timer);
  }, [banners.length, isPaused]);

  if (!loaded) {
    return (
      <section aria-label="Memuat banner" className="shell pt-4 sm:pt-6">
        <div className="aspect-[2/1] w-full animate-pulse rounded-2xl bg-cream lg:aspect-[3/1]" />
      </section>
    );
  }

  if (banners.length === 0) {
    return null;
  }

  function goToSlide(index: number) {
    setActiveIndex(index);
    if (trackRef.current) {
      trackRef.current.scrollTo({
        left: index * trackRef.current.clientWidth,
        behavior: "smooth",
      });
    }
  }

  return (
    <section
      aria-label="Banner Poster Celmira Tailor"
      className="shell pt-4 sm:pt-6"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchEnd={() => setIsPaused(false)}
      onTouchStart={() => setIsPaused(true)}
    >
      <div className="relative overflow-hidden rounded-2xl shadow-sm">
        <div
          className="flex snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          onScroll={(e) => {
            const el = e.currentTarget;
            if (el.clientWidth > 0) {
              const idx = Math.round(el.scrollLeft / el.clientWidth);
              if (idx !== activeIndex && idx >= 0 && idx < banners.length) {
                setActiveIndex(idx);
              }
            }
          }}
          ref={trackRef}
        >
          {banners.map((banner, index) => {
            const img = (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                alt={banner.altText}
                className="aspect-[2/1] w-full object-cover object-center lg:aspect-[3/1]"
                height={600}
                loading={index === 0 ? "eager" : "lazy"}
                src={banner.imageUrl}
                width={1800}
              />
            );

            return (
              <div className="w-full shrink-0 snap-center" key={banner.id}>
                {banner.linkPath ? (
                  <Link className="block" href={banner.linkPath}>
                    {img}
                  </Link>
                ) : (
                  img
                )}
              </div>
            );
          })}
        </div>

        {banners.length > 1 ? (
          <div className="absolute inset-x-0 bottom-2 flex justify-center gap-1.5">
            {banners.map((banner, idx) => (
              <button
                aria-label={`Lihat banner ${idx + 1}`}
                className="inline-flex h-7 w-7 items-center justify-center rounded-full"
                key={banner.id}
                onClick={() => goToSlide(idx)}
                type="button"
              >
                <span
                  className={`h-2 rounded-full transition-all ${
                    idx === activeIndex
                      ? "w-5 bg-white shadow-xs"
                      : "w-2 bg-white/60"
                  }`}
                />
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}
