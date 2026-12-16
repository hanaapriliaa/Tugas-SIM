"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { PortfolioLightbox } from "@/components/catalog/PortfolioLightbox";
import { buttonClass } from "@/components/ui/ButtonLink";
import { ArrowRight } from "@/components/ui/icons";
import {
  buildWhatsAppUrl,
  CATALOG_CLOSING_CTA,
  CATALOG_HERO_COPY,
  CATALOG_ORDER_TYPES,
  PORTFOLIO_PHOTOS,
  PORTFOLIO_SECTION_COPY,
} from "@/lib/catalog-content";

export function CatalogExplorer() {
  const [officialWhatsapp, setOfficialWhatsapp] = useState<string | null>(null);
  const [activeAnchor, setActiveAnchor] = useState<"katalog" | "portofolio">("katalog");
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function loadContact() {
      try {
        const res = await fetch("/api/site/contact-info");
        if (!res.ok) return;
        const data = (await res.json()) as { officialWhatsappNumber?: string | null };
        if (!cancelled) {
          setOfficialWhatsapp(data.officialWhatsappNumber ?? null);
        }
      } catch {
        // Biarkan kosong jika gagal memuat
      }
    }
    void loadContact();
    return () => {
      cancelled = true;
    };
  }, []);

  const konsultasiUrl = buildWhatsAppUrl(
    officialWhatsapp,
    "Halo Celmira Boutique, saya ingin berkonsultasi mengenai jasa jahit custom."
  );
  const kebayaUrl = buildWhatsAppUrl(
    officialWhatsapp,
    "Halo Celmira Boutique, saya ingin berkonsultasi mengenai kebaya brokat custom."
  );
  const adminUrl = buildWhatsAppUrl(
    officialWhatsapp,
    "Halo Admin Celmira Boutique, saya punya model busana yang ingin dibuat."
  );

  const latestPhotos = PORTFOLIO_PHOTOS.filter((p) => p.group === "terbaru");
  const otherPhotos = PORTFOLIO_PHOTOS.filter((p) => p.group === "lainnya");

  function scrollToSection(id: "katalog" | "portofolio") {
    setActiveAnchor(id);
    const el = document.getElementById(id);
    if (!el) return;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  }

  return (
    <div className="mx-auto max-w-[1200px] px-5 py-12 sm:px-8 lg:py-16">
      {/* 1. Hero ringkas */}
      <section className="max-w-3xl">
        <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.22em] text-cocoa">
          {CATALOG_HERO_COPY.eyebrow}
        </p>
        <h1 className="mt-3 font-[family-name:var(--font-display)] text-3xl leading-tight text-espresso sm:text-4xl lg:text-[2.75rem]">
          {CATALOG_HERO_COPY.title}
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-muted sm:text-base">
          {CATALOG_HERO_COPY.intro}
        </p>
        <div className="mt-7 flex flex-wrap items-center gap-3">
          <Link className={buttonClass("solid")} href="/orders">
            Mulai Pesanan
          </Link>
          {konsultasiUrl ? (
            <a
              className={buttonClass("outline")}
              href={konsultasiUrl}
              rel="noreferrer"
              target="_blank"
            >
              Konsultasi Jasa Jahit
            </a>
          ) : null}
        </div>
      </section>

      {/* 2. KATALOG (Jenis pesanan) */}
      <section className="scroll-mt-24 py-16 lg:py-24" id="katalog">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.22em] text-cocoa">
              Katalog
            </p>
            <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl text-espresso sm:text-3xl">
              Jenis pesanan
            </h2>
          </div>

          <nav aria-label="Navigasi bagian halaman" className="flex items-center gap-5 text-xs">
            <button
              className={`min-h-[36px] border-b-2 pb-1 tracking-[0.12em] uppercase transition-colors hover:translate-y-0! hover:shadow-none! motion-reduce:transition-none ${
                activeAnchor === "katalog"
                  ? "border-cocoa font-semibold text-espresso"
                  : "border-transparent text-muted hover:text-espresso"
              }`}
              onClick={() => scrollToSection("katalog")}
              type="button"
            >
              Katalog
            </button>
            <span aria-hidden="true" className="text-sand">
              /
            </span>
            <button
              className={`min-h-[36px] border-b-2 pb-1 tracking-[0.12em] uppercase transition-colors hover:translate-y-0! hover:shadow-none! motion-reduce:transition-none ${
                activeAnchor === "portofolio"
                  ? "border-cocoa font-semibold text-espresso"
                  : "border-transparent text-muted hover:text-espresso"
              }`}
              onClick={() => scrollToSection("portofolio")}
              type="button"
            >
              Portofolio
            </button>
          </nav>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {CATALOG_ORDER_TYPES.map((item) => (
            <article
              className="group flex flex-col justify-between rounded-xl border border-sand bg-white p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-cocoa/45 hover:shadow-md motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:p-7"
              key={item.number}
            >
              <div>
                <span className="font-mono text-xs font-semibold tracking-[0.14em] text-cocoa">
                  {item.number}
                </span>
                <h3 className="mt-2 font-[family-name:var(--font-display)] text-xl text-espresso">
                  {item.displayName}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  {item.description}
                </p>
              </div>

              <div className="mt-5 border-t border-sand/80 pt-4">
                <Link
                  className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-cocoa transition-colors group-hover:text-espresso"
                  href={item.orderHref}
                >
                  <span>Pesan</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 4. PORTOFOLIO (Sebagian hasil jahitan kami) */}
      <section
        className="scroll-mt-24 border-t border-sand py-16 lg:py-24"
        id="portofolio"
      >
        <div className="max-w-2xl">
          <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.22em] text-cocoa">
            Portofolio
          </p>
          <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl text-espresso sm:text-3xl">
            {PORTFOLIO_SECTION_COPY.title}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
            {PORTFOLIO_SECTION_COPY.intro}
          </p>
        </div>

        {/* 4b. Karya terbaru: Kebaya Brokat */}
        <div className="mt-12">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-xl">
              <h3 className="font-[family-name:var(--font-display)] text-xl text-espresso sm:text-2xl">
                {PORTFOLIO_SECTION_COPY.latestTitle}
              </h3>
              <p className="mt-1.5 text-sm text-muted">
                {PORTFOLIO_SECTION_COPY.latestIntro}
              </p>
            </div>
            {kebayaUrl ? (
              <a
                className={buttonClass("outline")}
                href={kebayaUrl}
                rel="noreferrer"
                target="_blank"
              >
                Konsultasi Kebaya
              </a>
            ) : null}
          </div>

          <div className="mt-6 grid gap-6 md:grid-cols-2">
            {latestPhotos.map((photo) => {
              const globalIdx = PORTFOLIO_PHOTOS.findIndex((p) => p.id === photo.id);
              return (
                <figure className="space-y-3" key={photo.id}>
                  <button
                    aria-label={`Buka pratinjau ${photo.alt}`}
                    className="group block w-full overflow-hidden rounded-2xl border border-sand bg-cream text-left"
                    onClick={(e) => {
                      lastTriggerRef.current = e.currentTarget;
                      setLightboxIndex(globalIdx);
                    }}
                    type="button"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      alt={photo.alt}
                      className="aspect-[3/4] w-full object-cover transition-transform duration-300 group-hover:scale-[1.02] motion-reduce:transition-none"
                      decoding="async"
                      height={1600}
                      loading="lazy"
                      src={photo.src}
                      width={1200}
                    />
                  </button>
                  {photo.caption ? (
                    <figcaption className="text-xs leading-relaxed text-muted">
                      {photo.caption}
                    </figcaption>
                  ) : null}
                </figure>
              );
            })}
          </div>
        </div>

        {/* 4c. Karya lainnya: 9 foto tanpa keterangan */}
        <div className="mt-16">
          <h3 className="font-[family-name:var(--font-display)] text-xl text-espresso sm:text-2xl">
            {PORTFOLIO_SECTION_COPY.othersTitle}
          </h3>

          <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-3 lg:gap-6">
            {otherPhotos.map((photo) => {
              const globalIdx = PORTFOLIO_PHOTOS.findIndex((p) => p.id === photo.id);
              return (
                <button
                  aria-label={`Buka pratinjau ${photo.alt}`}
                  className="group block w-full overflow-hidden rounded-2xl border border-sand bg-cream"
                  key={photo.id}
                  onClick={(e) => {
                    lastTriggerRef.current = e.currentTarget;
                    setLightboxIndex(globalIdx);
                  }}
                  type="button"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    alt={photo.alt}
                    className="aspect-[3/4] w-full object-cover transition-transform duration-300 group-hover:scale-[1.02] motion-reduce:transition-none"
                    decoding="async"
                    height={1600}
                    loading="lazy"
                    src={photo.src}
                    width={1200}
                  />
                </button>
              );
            })}
          </div>
        </div>

        <p className="mt-10 max-w-2xl text-sm leading-relaxed text-muted">
          {PORTFOLIO_SECTION_COPY.closingNote}
        </p>
      </section>

      {/* 5. Penutup ajakan */}
      <section className="border-t border-sand py-16 lg:py-20">
        <div className="max-w-2xl">
          <h2 className="font-[family-name:var(--font-display)] text-2xl text-espresso sm:text-3xl">
            {CATALOG_CLOSING_CTA.title}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
            {CATALOG_CLOSING_CTA.description}
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link className={buttonClass("solid")} href="/orders">
              Mulai Pesanan
            </Link>
            {adminUrl ? (
              <a
                className={buttonClass("outline")}
                href={adminUrl}
                rel="noreferrer"
                target="_blank"
              >
                Hubungi Admin
              </a>
            ) : null}
          </div>
        </div>
      </section>

      <PortfolioLightbox
        activeIndex={lightboxIndex}
        onChangeIndex={setLightboxIndex}
        onClose={() => {
          setLightboxIndex(null);
          lastTriggerRef.current?.focus();
        }}
        photos={PORTFOLIO_PHOTOS}
      />
    </div>
  );
}
