import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { garmentCategories } from "../lib/booking-options.ts";
import {
  buildWhatsAppUrl,
  CATALOG_ORDER_TYPES,
  PORTFOLIO_PHOTOS,
} from "../lib/catalog-content.ts";

describe("Halaman Katalog & Portofolio", () => {
  it("memetakan setiap jenis pesanan ber-kategori ke ID kategori internal yang valid", () => {
    const validIds = new Set(garmentCategories.map((c) => c.id));
    for (const item of CATALOG_ORDER_TYPES) {
      if (item.categoryId !== null) {
        assert.equal(
          validIds.has(item.categoryId),
          true,
          `Kategori tidak valid: ${item.categoryId}`
        );
      }
    }
  });

  it("memastikan seluruh berkas foto portofolio ada di public/images/portfolio/", () => {
    assert.equal(PORTFOLIO_PHOTOS.length, 11);
    for (const photo of PORTFOLIO_PHOTOS) {
      const relativePath = photo.src.replace(/^\//, "");
      const fullPath = path.join(process.cwd(), "public", relativePath);
      assert.equal(fs.existsSync(fullPath), true, `File tidak ditemukan: ${fullPath}`);
    }
  });

  it("membuat tautan WhatsApp hanya jika nomor resmi tersedia", () => {
    assert.equal(buildWhatsAppUrl("", "Halo"), null);
    assert.equal(buildWhatsAppUrl(null, "Halo"), null);
    assert.equal(
      buildWhatsAppUrl("+62 812-3456-7890", "Halo Celmira"),
      "https://wa.me/6281234567890?text=Halo%20Celmira"
    );
  });
});
