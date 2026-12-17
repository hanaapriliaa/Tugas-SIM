"use client";

import Link from "next/link";
import { useState } from "react";
import { ExternalLink, Image as ImageIcon, Layers, Ruler } from "lucide-react";
import { AdminTemplateManager } from "@/components/admin/AdminTemplateManager";
import { BannerManager } from "@/components/admin/BannerManager";
import { celmiraDesignReferences } from "@/lib/booking-options";
import { portfolioItems } from "@/lib/portfolio";

type ContentTab = "banner" | "katalog" | "template";

export function AdminWebsiteContentWorkspace() {
  const [activeTab, setActiveTab] = useState<ContentTab>("banner");

  const tabs: Array<{ id: ContentTab; label: string; icon: typeof ImageIcon }> = [
    { id: "banner", label: "Banner & Beranda", icon: ImageIcon },
    { id: "katalog", label: "Katalog & Portofolio", icon: Layers },
    { id: "template", label: "Template Ukuran & Kategori", icon: Ruler },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          Kelola banner beranda, katalog referensi, portofolio, dan template kategori website
          pelanggan Celmira.
        </p>
        <Link
          className="inline-flex items-center gap-1.5 rounded-full border border-cocoa/25 bg-ivory px-3.5 py-1.5 text-xs font-medium text-espresso hover:bg-cream"
          href="/"
          target="_blank"
        >
          <span>Pratinjau Website Pelanggan</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-cocoa/12 pb-3">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium transition-all ${
                active
                  ? "bg-espresso text-ivory shadow-2xs"
                  : "border border-cocoa/20 bg-ivory text-espresso hover:border-espresso"
              }`}
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              type="button"
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === "banner" ? <BannerManager /> : null}

      {activeTab === "katalog" ? (
        <div className="flex flex-col gap-6">
          <div className="rounded-2xl border border-cocoa/15 bg-cream/45 px-4 py-3 text-xs text-muted">
            Daftar di bawah bersumber langsung dari konfigurasi katalog (`lib/booking-options.ts`)
            dan portofolio (`lib/portfolio.ts`) yang tampil di website pelanggan (`/catalog` dan
            beranda).
          </div>

          <section className="rounded-2xl border border-cocoa/15 bg-ivory p-5">
            <div className="flex items-center justify-between gap-2 border-b border-cocoa/12 pb-3">
              <div>
                <h2 className="font-[family-name:var(--font-display)] text-lg text-espresso">
                  Katalog Desain Referensi ({celmiraDesignReferences.length} Item)
                </h2>
                <p className="text-xs text-muted">
                  Tampil pada halaman Katalog dan Tahap 1 Mulai Pesanan.
                </p>
              </div>
              <Link
                className="text-xs font-medium text-cocoa underline underline-offset-4 hover:text-espresso"
                href="/catalog"
                target="_blank"
              >
                Buka /catalog
              </Link>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {celmiraDesignReferences.map((item) => (
                <article
                  className="rounded-xl border border-cocoa/15 bg-cream/25 p-3.5 text-xs"
                  key={item.id}
                >
                  <p className="font-semibold text-espresso">{item.title}</p>
                  <p className="mt-0.5 text-[0.6875rem] uppercase tracking-[0.1em] text-cocoa">
                    {item.categoryId}
                  </p>
                  <p className="mt-1.5 line-clamp-2 text-muted">{item.description}</p>
                </article>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-cocoa/15 bg-ivory p-5">
            <h2 className="font-[family-name:var(--font-display)] text-lg text-espresso">
              Galeri Portofolio ({portfolioItems.length} Foto)
            </h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {portfolioItems.slice(0, 6).map((item, idx) => (
                <article
                  className="rounded-xl border border-cocoa/15 bg-cream/25 p-3.5 text-xs"
                  key={`${item.title}-${idx}`}
                >
                  <p className="font-semibold text-espresso">{item.title}</p>
                  <p className="mt-0.5 text-[0.6875rem] uppercase tracking-[0.1em] text-cocoa">
                    Portofolio
                  </p>
                </article>
              ))}
            </div>
          </section>
        </div>
      ) : null}

      {activeTab === "template" ? <AdminTemplateManager /> : null}
    </div>
  );
}
