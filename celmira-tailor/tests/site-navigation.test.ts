import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { createInitialOrderDraft } from "../lib/booking-options.ts";
import {
  mapOrderStatusToDisplay,
  selectPrimaryGuestOrder,
} from "../lib/order-status-display.ts";
import { getProductionStageLabel } from "../lib/order-journey.ts";
import { ORDER_STATUS_META, PRODUCTION_STAGES } from "../lib/order-tracking.ts";
import {
  SITE_NAV_GROUPS,
  getAllSiteNavHrefs,
  getLockedStepHint,
  getMaxUnlockedStep,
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

  it("memuat struktur grup AKUN (1 item), MENU UTAMA (5 item), dan INFORMASI (3 item) sesuai konfigurasi", () => {
    assert.equal(SITE_NAV_GROUPS.length, 3);
    assert.equal(SITE_NAV_GROUPS[0].label, "AKUN");
    assert.equal(SITE_NAV_GROUPS[0].items.length, 1);
    assert.equal(SITE_NAV_GROUPS[1].label, "MENU UTAMA");
    assert.equal(SITE_NAV_GROUPS[1].items.length, 5);
    assert.equal(SITE_NAV_GROUPS[2].label, "INFORMASI");
    assert.equal(SITE_NAV_GROUPS[2].items.length, 3);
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
    assert.ok(blockedAt2.message?.includes("Detail Desain"));
    assert.ok(blockedAt2.message?.includes("Identitas"));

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
      assert.ok(display.helperText.length > 0);
    }

    // Enam tahap pelanggan tetap memakai label terpusat, sementara detail
    // tahap produksi internal muncul pada sub-status memakai label terpusat.
    for (const stage of PRODUCTION_STAGES) {
      const display = mapOrderStatusToDisplay("dalam_produksi", stage.id);
      const isFinished = stage.id === "pesanan_selesai";
      assert.equal(display.badge, isFinished ? "Selesai" : "Berlangsung");
      assert.equal(display.stageLabel, isFinished ? "Selesai" : "Proses");
      if (!isFinished) {
        assert.ok(
          display.helperText
            .toLowerCase()
            .includes(getProductionStageLabel(stage.id).toLowerCase())
        );
      }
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

  it("getMaxUnlockedStep mengunci langkah secara berurutan berdasarkan validasi draf aktual", () => {
    const emptyDraft = createInitialOrderDraft();
    assert.equal(getMaxUnlockedStep(emptyDraft), 1);
    assert.equal(getLockedStepHint(1), "Selesaikan langkah 1 dulu");

    // Langkah 1 & 2 selesai -> langkah 3 terbuka (langkah 4-5 terkunci)
    const step12Done = {
      ...emptyDraft,
      categoryId: "gamis" as const,
      designSource: "celmira" as const,
      selectedCelmiraDesignId: "celmira-gamis-abaya-silk",
    };
    assert.equal(getMaxUnlockedStep(step12Done), 3);

    // Langkah 1-4 selesai -> langkah 5 terbuka
    const future = new Date(Date.now() + 21 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const step14Done = {
      ...step12Done,
      measurements: {
        ...step12Done.measurements,
        mode: "manual" as const,
        values: {
          bust: "92",
          waist: "76",
          hip: "98",
          shoulderWidth: "38",
          sleeveLength: "57",
          garmentLength: "138",
          neckCircumference: "36",
        },
      },
      customer: {
        fullName: "Nadia",
        whatsapp: "081234567890",
        email: "nadia@example.com",
      },
      delivery: {
        method: "pickup" as const,
        addressLine: "",
        city: "",
        postalCode: "",
        courierNote: "",
      },
      targetDate: future,
    };
    assert.equal(getMaxUnlockedStep(step14Done), 5);

    // Jika tanggal target diblokir jadwal admin -> langkah 5 terkunci di 4
    assert.equal(getMaxUnlockedStep(step14Done, { blockedDates: [{ date: future }] }), 4);

    // Mengubah langkah 2 menjadi tidak valid -> otomatis mengunci kembali langkah 3-5
    const step2Broken = {
      ...step14Done,
      specifications: { ...step14Done.specifications, fabric: "" },
    };
    assert.equal(getMaxUnlockedStep(step2Broken), 2);
  });
});
