import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import {
  mapOrderStatusToDisplay,
  selectPrimaryGuestOrder,
} from "../lib/order-status-display.ts";
import { ORDER_STATUS_META, PRODUCTION_STAGES } from "../lib/order-tracking.ts";
import {
  SITE_NAV_GROUPS,
  getAllSiteNavHrefs,
  resolveBookingStepGuard,
} from "../lib/site-nav.ts";
import type { OrderStatus, SubmittedOrder } from "@/lib/types/tailor";

const APP_SITE_DIR = path.resolve(process.cwd(), "app", "(site)");

function resolveRoutePageFile(rawHref: string): string {
  const [pathnameOnly] = rawHref.split(/[?#]/);
  if (pathnameOnly === "/") {
    return path.join(APP_SITE_DIR, "page.tsx");
  }
  const segments = pathnameOnly.replace(/^\/+/, "").split("/");
  return path.join(APP_SITE_DIR, ...segments, "page.tsx");
}

describe("Site Navigation Config, Anchors, Step Guard, & Order Status Display", () => {
  it("setiap href pada konfigurasi menu menunjuk ke route page.tsx yang benar-benar ada dan setiap anchor memiliki id di halaman tujuan", () => {
    const entries = getAllSiteNavHrefs();
    assert.ok(entries.length >= 10, "Harus memiliki seluruh tautan menu utama dan informasi");

    for (const entry of entries) {
      assert.ok(
        !entry.href.startsWith("/admin"),
        `Menu customer tidak boleh memuat link admin: ${entry.href}`
      );
      const pageFile = resolveRoutePageFile(entry.href);
      assert.ok(
        fs.existsSync(pageFile),
        `Route tujuan tidak ditemukan untuk ${entry.id} (${entry.href}) -> ${pageFile}`
      );

      if (entry.anchorId) {
        const source = fs.readFileSync(pageFile, "utf8");
        const hasAnchor =
          source.includes(`id="${entry.anchorId}"`) ||
          source.includes(`id='${entry.anchorId}'`);
        assert.ok(
          hasAnchor,
          `Anchor #${entry.anchorId} tidak ditemukan di ${pageFile}`
        );
      }
    }
  });

  it("memuat struktur grup MENU UTAMA (5 item) dan INFORMASI (3 item) sesuai referensi", () => {
    assert.equal(SITE_NAV_GROUPS.length, 2);
    assert.equal(SITE_NAV_GROUPS[0].label, "MENU UTAMA");
    assert.equal(SITE_NAV_GROUPS[0].items.length, 5);
    assert.equal(SITE_NAV_GROUPS[1].label, "INFORMASI");
    assert.equal(SITE_NAV_GROUPS[1].items.length, 3);
  });

  it("menjaga validasi berurutan pada deep-link langkah Mulai Pesanan (1..5)", () => {
    // Langkah 1 selalu boleh
    assert.deepEqual(resolveBookingStepGuard(1, () => false), {
      allowedStep: 1,
      blocked: false,
      message: null,
    });

    // Meminta langkah 4 saat langkah 2 belum valid -> ditahan di langkah 2
    const blockedAt2 = resolveBookingStepGuard(4, (step) => step === 1);
    assert.equal(blockedAt2.blocked, true);
    assert.equal(blockedAt2.allowedStep, 2);
    assert.ok(blockedAt2.message?.includes("Lengkapi langkah sebelumnya"));

    // Meminta langkah 3 saat langkah 1 & 2 valid -> diizinkan
    const allowedAt3 = resolveBookingStepGuard(3, (step) => step <= 2);
    assert.equal(allowedAt3.blocked, false);
    assert.equal(allowedAt3.allowedStep, 3);
    assert.equal(allowedAt3.message, null);
  });

  it("memetakan seluruh 13 OrderStatus dan 10 ProductionStage ke badge dan nama tahap yang valid", () => {
    const validBadges = new Set(["Berlangsung", "Perlu Tindakan", "Selesai", "Dibatalkan"]);
    const allStatuses = Object.keys(ORDER_STATUS_META) as OrderStatus[];

    assert.equal(allStatuses.length, 13);
    for (const status of allStatuses) {
      const display = mapOrderStatusToDisplay(status, "menunggu_produksi");
      assert.ok(validBadges.has(display.badge), `Badge tidak valid untuk ${status}`);
      assert.ok(display.stageLabel.length > 0);
      assert.equal(display.helperText, "Status mengikuti perkembangan pesanan.");
    }

    // Pastikan seluruh 10 tahap produksi terpetakan jelas saat status dalam_produksi
    for (const stage of PRODUCTION_STAGES) {
      const display = mapOrderStatusToDisplay("dalam_produksi", stage.id);
      assert.equal(display.badge, "Berlangsung");
      assert.equal(display.stageLabel, stage.label);
    }
  });

  it("memilih pesanan aktif terbaru terlebih dahulu pada panel Status Pesanan", () => {
    const empty = selectPrimaryGuestOrder([]);
    assert.equal(empty.primaryOrder, null);
    assert.equal(empty.activeCount, 0);

    const doneOrder = { id: "o-1", status: "selesai" } as SubmittedOrder;
    const activeOrder = { id: "o-2", status: "menunggu_dp" } as SubmittedOrder;
    const picked = selectPrimaryGuestOrder([doneOrder, activeOrder]);
    assert.equal(picked.primaryOrder?.id, "o-2");
    assert.equal(picked.activeCount, 1);
    assert.equal(picked.totalCount, 2);
  });
});
