import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  ANALYTICS_DECISION_THRESHOLDS,
  computeAdminAnalytics,
  filterOrdersByRange,
  mapOrderToSankeyPath,
  parseAnalyticsRange,
} from "../lib/admin-analytics.ts";
import { createDefaultProductionCapacityConfig } from "../lib/admin-modules.ts";
import type { SubmittedOrder } from "@/lib/types/tailor";

function makeOrder(overrides: Partial<SubmittedOrder> = {}): SubmittedOrder {
  const nowIso = "2026-12-01T10:00:00.000Z";
  return {
    id: overrides.id ?? `ord-${Math.random().toString(36).slice(2, 8)}`,
    orderCode: overrides.orderCode ?? "CT-20261201-AAAA",
    trackingAccessCode: "ABC123",
    createdAt: overrides.createdAt ?? nowIso,
    updatedAt: overrides.updatedAt ?? nowIso,
    persistenceMode: "cloudflare-d1",
    status: overrides.status ?? "menunggu_penawaran",
    productionStage: overrides.productionStage ?? "menunggu_produksi",
    categoryId: overrides.categoryId ?? "gamis",
    categoryName: overrides.categoryName ?? "Gamis",
    designSource: "celmira",
    designTitle: "Abaya Silk",
    attachments: [],
    specifications: {
      fabric: "Silk",
      customFabricNote: "",
      colorName: "Ivory",
      colorHex: "#FBF7F2",
      sleeveStyle: "Manset",
      collarStyle: "Shanghai",
      lengthOption: "138 cm",
      laceDetail: "Tanpa renda",
      embroideryDetail: "Tanpa bordir",
      buttonStyle: "Kancing bungkus",
      zipperStyle: "Resleting Jepang",
      notes: "",
    },
    measurements: {
      mode: "manual",
      values: {
        bust: "92",
        waist: "74",
        hip: "98",
        shoulderWidth: "38",
        sleeveLength: "56",
        garmentLength: "138",
        neckCircumference: "36",
      },
      fitPreferenceNote: "",
      sampleGarmentNote: "",
    },
    customer: overrides.customer ?? {
      fullName: "Nadia",
      whatsapp: "081234567890",
      email: "nadia@example.com",
    },
    delivery: overrides.delivery ?? {
      method: "shipping",
      addressLine: "Jl. Kaliurang",
      city: "Sleman",
      postalCode: "55581",
      courierNote: "",
    },
    targetDate: "2026-12-20",
    invoice: overrides.invoice ?? {
      quoteStatus: "belum_dikirim",
      tailoringFee: null,
      shippingFee: null,
      dpAmount: null,
      dpDueAt: null,
      settlementTailoringAmount: null,
      settlementTotalAmount: null,
    },
    payments: overrides.payments ?? [],
    history: [],
  };
}

describe("Admin Analytics & Decision Support Engine", () => {
  const fixedNow = new Date("2026-12-07T12:00:00.000Z");
  const defaultCapacity = createDefaultProductionCapacityConfig(fixedNow);

  it("mengembalikan empty state yang jujur saat tidak ada pesanan", () => {
    const result = computeAdminAnalytics([], defaultCapacity, { range: "90d", now: fixedNow });
    assert.equal(result.summary.totalOrders, 0);
    assert.equal(result.summary.verifiedRevenue, 0);
    assert.equal(result.summary.quoteConversionRate, null);
    assert.equal(result.pie.byCategory.length, 0);
    assert.equal(result.sankey.nodes.length, 0);
    assert.equal(result.sankey.links.length, 0);
    assert.equal(result.sankey.largestDropOff, null);
    assert.equal(result.decisions.length, 0);
  });

  it("memvalidasi parameter range dan memfilter pesanan berdasarkan tanggal dibuat", () => {
    assert.equal(parseAnalyticsRange("30d"), "30d");
    assert.equal(parseAnalyticsRange("90d"), "90d");
    assert.equal(parseAnalyticsRange("all"), "all");
    assert.equal(parseAnalyticsRange("invalid"), "90d");

    const recent = makeOrder({ id: "recent", createdAt: "2026-12-01T10:00:00.000Z" });
    const mid = makeOrder({ id: "mid", createdAt: "2026-10-15T10:00:00.000Z" });
    const old = makeOrder({ id: "old", createdAt: "2026-06-01T10:00:00.000Z" });

    assert.equal(filterOrdersByRange([recent, mid, old], "30d", fixedNow).length, 1);
    assert.equal(filterOrdersByRange([recent, mid, old], "90d", fixedNow).length, 2);
    assert.equal(filterOrdersByRange([recent, mid, old], "all", fixedNow).length, 3);
  });

  it("memetakan alur Sankey secara konsisten tanpa link bernilai 0 dan mendeteksi drop-off", () => {
    const completedOrder = makeOrder({
      orderCode: "CT-DONE-1",
      status: "selesai",
      productionStage: "pesanan_selesai",
      invoice: {
        quoteStatus: "disetujui",
        quoteSentAt: "2026-11-20T10:00:00.000Z",
        tailoringFee: 600000,
        shippingFee: 20000,
        dpAmount: 300000,
        dpDueAt: "2026-11-21T10:00:00.000Z",
        settlementTailoringAmount: 300000,
        settlementTotalAmount: 320000,
      },
      payments: [
        {
          id: "p-dp-1",
          invoiceNumber: "INV-DP-1",
          stage: "dp",
          tailoringPortion: 300000,
          shippingPortion: 0,
          totalAmount: 300000,
          method: "qris",
          verificationStatus: "terverifikasi",
        },
        {
          id: "p-ln-1",
          invoiceNumber: "INV-LN-1",
          stage: "pelunasan",
          tailoringPortion: 300000,
          shippingPortion: 20000,
          totalAmount: 320000,
          method: "qris",
          verificationStatus: "terverifikasi",
        },
      ],
    });

    const rejectedOrder = makeOrder({
      orderCode: "CT-REJ-1",
      status: "penawaran_ditolak",
      invoice: {
        quoteStatus: "ditolak",
        quoteSentAt: "2026-12-01T10:00:00.000Z",
        tailoringFee: 500000,
        shippingFee: 0,
        dpAmount: 250000,
        dpDueAt: null,
        settlementTailoringAmount: 250000,
        settlementTotalAmount: 250000,
      },
    });

    const pathDone = mapOrderToSankeyPath(completedOrder, fixedNow);
    assert.equal(pathDone[0], "pesanan_masuk");
    assert.equal(pathDone[pathDone.length - 1], "pesanan_selesai");
    assert.ok(pathDone.includes("dp_terverifikasi"));
    assert.ok(pathDone.includes("proses_penjahitan"));

    const analytics = computeAdminAnalytics([completedOrder, rejectedOrder], defaultCapacity, {
      range: "90d",
      now: fixedNow,
    });

    assert.ok(analytics.sankey.links.every((l) => l.value > 0));
    assert.equal(analytics.sankey.largestDropOff?.targetLabel, "Penawaran Ditolak");
    assert.equal(analytics.sankey.largestDropOff?.count, 1);
    assert.equal(analytics.summary.verifiedRevenue, 620000);
    assert.equal(analytics.summary.quoteConversionRate, 50);
  });

  it("menghasilkan rekomendasi keputusan berbasis aturan (DP overdue, bukti tertunda, bottleneck, kapasitas, WA follow-up, pelunasan, konversi, kategori)", () => {
    const overdueOrder = makeOrder({
      orderCode: "CT-OVERDUE-1",
      categoryId: "gamis",
      categoryName: "Gamis",
      status: "perlu_tinjauan_admin",
      invoice: {
        quoteStatus: "disetujui",
        quoteSentAt: "2026-12-01T08:00:00.000Z",
        tailoringFee: 500000,
        shippingFee: 0,
        dpAmount: 250000,
        dpDueAt: "2026-12-03T08:00:00.000Z",
        settlementTailoringAmount: 250000,
        settlementTotalAmount: 250000,
      },
    });

    const pendingVerifyOrder = makeOrder({
      orderCode: "CT-VERIFY-1",
      categoryId: "gamis",
      categoryName: "Gamis",
      status: "menunggu_verifikasi_dp",
      invoice: {
        quoteStatus: "disetujui",
        quoteSentAt: "2026-12-05T08:00:00.000Z",
        tailoringFee: 400000,
        shippingFee: 0,
        dpAmount: 200000,
        dpDueAt: "2026-12-08T08:00:00.000Z",
        settlementTailoringAmount: 200000,
        settlementTotalAmount: 200000,
      },
      payments: [
        {
          id: "p-wait-1",
          invoiceNumber: "INV-DP-W1",
          stage: "dp",
          tailoringPortion: 200000,
          shippingPortion: 0,
          totalAmount: 200000,
          method: "qris",
          proofFileName: "bukti.png",
          proofUploadedAt: "2026-12-07T01:00:00.000Z", // 11 jam sebelum fixedNow (> 6 jam)
          verificationStatus: "menunggu_verifikasi_admin",
        },
      ],
    });

    const staleQuoteOrder = makeOrder({
      orderCode: "CT-QUOTE-1",
      categoryId: "kebaya",
      categoryName: "Kebaya",
      status: "penawaran_dikirim",
      invoice: {
        quoteStatus: "menunggu_persetujuan",
        quoteSentAt: "2026-12-02T10:00:00.000Z", // 5 hari sebelum fixedNow (> 2 hari)
        tailoringFee: 750000,
        shippingFee: 20000,
        dpAmount: 375000,
        dpDueAt: null,
        settlementTailoringAmount: 375000,
        settlementTotalAmount: 395000,
      },
    });

    const sewing1 = makeOrder({
      orderCode: "CT-SEW-1",
      categoryId: "gamis",
      categoryName: "Gamis",
      status: "dalam_produksi",
      productionStage: "proses_penjahitan",
      invoice: {
        quoteStatus: "disetujui",
        quoteSentAt: "2026-11-28T10:00:00.000Z",
        tailoringFee: 500000,
        shippingFee: 0,
        dpAmount: 250000,
        dpDueAt: "2026-11-29T10:00:00.000Z",
        settlementTailoringAmount: 250000,
        settlementTotalAmount: 250000,
      },
      payments: [
        {
          id: "p-s1",
          invoiceNumber: "INV-DP-S1",
          stage: "dp",
          tailoringPortion: 250000,
          shippingPortion: 0,
          totalAmount: 250000,
          method: "qris",
          verificationStatus: "terverifikasi",
        },
      ],
    });

    const sewing2 = makeOrder({
      ...sewing1,
      id: "ord-sew-2",
      orderCode: "CT-SEW-2",
    });

    const settlementWait = makeOrder({
      orderCode: "CT-LN-WAIT",
      categoryId: "gamis",
      categoryName: "Gamis",
      status: "selesai_jahit_menunggu_pelunasan",
      productionStage: "menunggu_pelunasan",
      delivery: { method: "pickup", addressLine: "", city: "", postalCode: "", courierNote: "" },
      invoice: {
        quoteStatus: "disetujui",
        quoteSentAt: "2026-11-25T10:00:00.000Z",
        tailoringFee: 600000,
        shippingFee: 0,
        dpAmount: 300000,
        dpDueAt: "2026-11-26T10:00:00.000Z",
        settlementInvoiceNumber: "INV-LN-W1",
        settlementTailoringAmount: 300000,
        settlementTotalAmount: 300000,
      },
      payments: [
        {
          id: "p-lnw-dp",
          invoiceNumber: "INV-DP-LNW",
          stage: "dp",
          tailoringPortion: 300000,
          shippingPortion: 0,
          totalAmount: 300000,
          method: "qris",
          verificationStatus: "terverifikasi",
        },
      ],
    });

    // Kuota mingguan diset 3 agar 3 pesanan aktif produksi -> 100% (>= 85%)
    const tightCapacity = { ...defaultCapacity, weeklyOrderLimit: 3 };
    const result = computeAdminAnalytics(
      [overdueOrder, pendingVerifyOrder, staleQuoteOrder, sewing1, sewing2, settlementWait],
      tightCapacity,
      { range: "90d", now: fixedNow }
    );

    const ruleKeys = new Set(result.decisions.map((d) => d.ruleKey));
    assert.ok(ruleKeys.has("dp_overdue"));
    assert.ok(ruleKeys.has("payment_verify_delay"));
    assert.ok(ruleKeys.has("capacity_high"));
    assert.ok(ruleKeys.has("production_bottleneck"));
    assert.ok(ruleKeys.has("quote_unanswered"));
    assert.ok(ruleKeys.has("settlement_receivable"));
    assert.ok(ruleKeys.has("category_demand"));

    // Pastikan WhatsApp follow-up URL tersedia untuk penawaran belum direspons
    const quoteRec = result.decisions.find((d) => d.ruleKey === "quote_unanswered");
    assert.ok(quoteRec?.whatsappUrl?.startsWith("https://wa.me/62"));

    // Pastikan pie fulfillment & kategori akurat
    assert.equal(result.pie.byFulfillmentMethod.length, 2);
    assert.equal(result.pie.byCategory[0].id, "gamis");
    assert.equal(result.thresholds.capacityHighPercent, ANALYTICS_DECISION_THRESHOLDS.capacityHighPercent);
  });
});
