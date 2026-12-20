import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  CUSTOMER_JOURNEY_STAGES,
  getActiveQuoteSections,
  getOrderJourney,
  getQuoteStatuses,
  allQuoteSectionsApproved,
  validateOfferedCompletionDate,
} from "../lib/order-journey.ts";
import {
  adminMarkCodSettlement,
  adminSendQuote,
  adminSendQuoteSection,
  customerRespondToQuote,
  customerRespondToQuoteSection,
  customerUploadPaymentProof,
  normalizeSubmittedOrder,
} from "../lib/order-tracking.ts";
import { ORDER_STATUS_META } from "../lib/order-tracking.ts";
import type { OrderStatus, SubmittedOrder } from "../lib/types/tailor.ts";

const T0 = new Date("2026-12-01T10:00:00.000Z");

function makeOrder(method: "shipping" | "pickup" = "shipping"): SubmittedOrder {
  return {
    id: "order-journey-1",
    orderCode: "CT-20261201-JRNY",
    trackingAccessCode: "JR12NY",
    createdAt: T0.toISOString(),
    updatedAt: T0.toISOString(),
    persistenceMode: "local-browser",
    status: "menunggu_penawaran",
    productionStage: "menunggu_produksi",
    categoryId: "kebaya",
    categoryName: "Kebaya",
    designSource: "celmira",
    designTitle: "Kebaya Brokat Panjang",
    attachments: [],
    specifications: {
      fabric: "Brokat",
      customFabricNote: "",
      colorName: "Maroon",
      colorHex: "#6f2631",
      sleeveStyle: "Lengan panjang",
      collarStyle: "Kerah V",
      lengthOption: "Selutut",
      laceDetail: "Renda tepi",
      embroideryDetail: "Payet",
      buttonStyle: "Kancing bungkus",
      zipperStyle: "Resleting belakang",
      notes: "",
    },
    measurements: {
      mode: "manual",
      values: {
        bust: "90",
        waist: "72",
        hip: "96",
        shoulderWidth: "38",
        sleeveLength: "55",
        garmentLength: "100",
        neckCircumference: "36",
      },
      sampleGarmentNote: "",
      fitPreferenceNote: "",
    },
    customer: {
      fullName: "Nadia Putri",
      whatsapp: "0812-3456-7890",
      email: "nadia@example.com",
    },
    delivery:
      method === "shipping"
        ? {
            method: "shipping",
            addressLine: "Jl. Kaliurang KM 7",
            city: "Sleman",
            postalCode: "55281",
            courierNote: "Reguler",
          }
        : {
            method: "pickup",
            addressLine: "",
            city: "",
            postalCode: "",
            courierNote: "",
          },
    targetDate: "2026-12-20",
    invoice: {
      quoteStatus: "belum_dikirim",
      tailoringFee: null,
      shippingFee: method === "pickup" ? 0 : null,
      dpAmount: null,
      dpDueAt: null,
      settlementTailoringAmount: null,
      settlementTotalAmount: null,
    },
    payments: [],
    history: [],
  };
}

function quotedOrder(): SubmittedOrder {
  const result = adminSendQuote(
    makeOrder(),
    { tailoringFee: 800_000, shippingFee: 25_000, estimatedCompletionDate: "2026-12-20" },
    T0
  );
  if (!result.ok) throw new Error(result.error);
  return result.order;
}

describe("Status Pesanan enam tahap", () => {
  it("memetakan seluruh 13 status lama ke tahap 1-6 atau Dibatalkan", () => {
    const statuses = Object.keys(ORDER_STATUS_META) as OrderStatus[];
    assert.equal(statuses.length, 13);
    for (const status of statuses) {
      const journey = getOrderJourney({
        ...makeOrder(),
        status,
        productionStage:
          status === "selesai"
            ? "pesanan_selesai"
            : status === "dalam_produksi"
              ? "persiapan_bahan"
              : "menunggu_produksi",
      });
      if (status === "dibatalkan") {
        assert.equal(journey.isCancelled, true);
        assert.equal(journey.badge, "Dibatalkan");
      } else {
        assert.ok(journey.stage && journey.stage >= 1 && journey.stage <= 6);
        assert.equal(CUSTOMER_JOURNEY_STAGES[journey.stage - 1].label, journey.stageLabel);
      }
    }
  });

  it("menampilkan tahap Pengajuan sebelum penawaran dan Konfirmasi setelah penawaran", () => {
    assert.equal(getOrderJourney(makeOrder()).stage, 1);
    const journey = getOrderJourney(quotedOrder());
    assert.equal(journey.stage, 2);
    assert.equal(journey.quoteStatuses.design, "menunggu_persetujuan");
    assert.equal(journey.quoteStatuses.schedule, "menunggu_persetujuan");
    assert.equal(journey.quoteStatuses.price, "menunggu_persetujuan");
  });
});

describe("Penawaran per bagian", () => {
  it("menyetujui satu bagian tidak menerbitkan DP sebelum ketiganya disetujui", () => {
    const quoted = quotedOrder();
    const design = customerRespondToQuoteSection(
      quoted,
      { section: "design", decision: "approve" },
      T0
    );
    assert.equal(design.ok, true);
    if (!design.ok) return;

    assert.equal(design.order.status, "penawaran_dikirim");
    assert.equal(design.order.invoice.dpInvoiceNumber, undefined);
    assert.equal(allQuoteSectionsApproved(design.order), false);
    assert.equal(getQuoteStatuses(design.order).design, "disetujui");
    assert.equal(getQuoteStatuses(design.order).price, "menunggu_persetujuan");

    const upload = customerUploadPaymentProof(
      design.order,
      { stage: "dp", proofFileName: "dp.jpg", proofMimeType: "image/jpeg", proofSize: 10_000 },
      T0
    );
    assert.equal(upload.ok, false, "DP tidak boleh dibayar sebelum semua bagian disetujui");
  });

  it("penolakan wajib catatan dan hanya bagian itu yang menjadi perlu revisi", () => {
    const quoted = quotedOrder();
    const withoutNote = customerRespondToQuoteSection(
      quoted,
      { section: "schedule", decision: "reject" },
      T0
    );
    assert.equal(withoutNote.ok, false);

    const rejected = customerRespondToQuoteSection(
      quoted,
      { section: "schedule", decision: "reject", note: "Tanggal terlalu mepet" },
      T0
    );
    assert.equal(rejected.ok, true);
    if (!rejected.ok) return;

    const statuses = getQuoteStatuses(rejected.order);
    assert.equal(statuses.schedule, "perlu_revisi");
    assert.equal(statuses.design, "menunggu_persetujuan");
    assert.equal(statuses.price, "menunggu_persetujuan");
    assert.equal(rejected.order.status, "penawaran_ditolak");
    assert.equal(rejected.order.invoice.quoteRejectionReason, "Tanggal terlalu mepet");
    assert.equal(getOrderJourney(rejected.order).subStatus, "Perlu Revisi Penawaran");
  });

  it("revisi admin hanya menggantikan bagian yang diubah dan mempertahankan persetujuan lain", () => {
    const quoted = quotedOrder();
    const design = customerRespondToQuoteSection(
      quoted,
      { section: "design", decision: "approve" },
      T0
    );
    assert.equal(design.ok, true);
    if (!design.ok) return;

    const revised = adminSendQuoteSection(
      design.order,
      {
        section: "schedule",
        content: { estimatedCompletionDate: "2026-12-28" },
        note: "Jadwal baru",
      },
      new Date("2026-12-02T10:00:00.000Z")
    );
    assert.equal(revised.ok, true);
    if (!revised.ok) return;

    assert.equal(getQuoteStatuses(revised.order).design, "disetujui");
    assert.equal(getQuoteStatuses(revised.order).schedule, "menunggu_persetujuan");
    assert.equal(getQuoteStatuses(revised.order).price, "menunggu_persetujuan");

    const scheduleSections = (revised.order.quoteSections ?? []).filter(
      (section) => section.section === "schedule"
    );
    assert.equal(scheduleSections.length, 2);
    assert.equal(scheduleSections[0].status, "digantikan");
    assert.equal(scheduleSections[1].status, "menunggu_persetujuan");
    assert.equal(scheduleSections[1].version, 2);
  });

  it("menerbitkan invoice DP otomatis setelah desain, jadwal, dan harga disetujui", () => {
    let order = quotedOrder();
    for (const section of ["design", "schedule"] as const) {
      const result = customerRespondToQuoteSection(order, { section, decision: "approve" }, T0);
      assert.equal(result.ok, true);
      if (!result.ok) return;
      order = result.order;
    }
    assert.equal(order.invoice.dpInvoiceNumber, undefined);

    const final = customerRespondToQuoteSection(
      order,
      { section: "price", decision: "approve" },
      T0,
      24
    );
    assert.equal(final.ok, true);
    if (!final.ok) return;
    assert.equal(final.order.status, "menunggu_dp");
    assert.equal(final.order.invoice.quoteStatus, "disetujui");
    assert.ok(final.order.invoice.dpInvoiceNumber?.startsWith("INV-DP-"));
    assert.equal(final.order.invoice.dpDueAt, "2026-12-02T10:00:00.000Z");
  });

  it("aksi persetujuan bagian idempoten dan tidak menerbitkan invoice ganda", () => {
    let order = quotedOrder();
    for (const section of ["design", "schedule", "price"] as const) {
      const result = customerRespondToQuoteSection(order, { section, decision: "approve" }, T0);
      assert.equal(result.ok, true);
      if (!result.ok) return;
      order = result.order;
    }
    const firstInvoice = order.invoice.dpInvoiceNumber;
    const repeat = customerRespondToQuoteSection(
      order,
      { section: "price", decision: "approve" },
      T0
    );
    assert.equal(repeat.ok, true);
    if (!repeat.ok) return;
    assert.equal(repeat.order.invoice.dpInvoiceNumber, firstInvoice);
    assert.equal(
      repeat.order.payments.filter((payment) => payment.stage === "dp").length,
      1
    );
  });

  it("menolak unggahan bukti DP setelah batas 24 jam tanpa bukti", () => {
    const approved = customerRespondToQuote(quotedOrder(), { decision: "approve" }, T0, 24);
    assert.equal(approved.ok, true);
    if (!approved.ok) return;

    const late = customerUploadPaymentProof(
      approved.order,
      { stage: "dp", proofFileName: "telat.jpg", proofMimeType: "image/jpeg", proofSize: 10_000 },
      new Date("2026-12-02T11:00:00.000Z")
    );
    assert.equal(late.ok, false);
    assert.match(late.ok ? "" : late.error, /24 jam/);
  });

  it("pesanan lama dengan satu persetujuan tetap valid dan dianggap tiga bagian disetujui", () => {
    const legacy = normalizeSubmittedOrder({
      ...makeOrder(),
      status: "menunggu_dp",
      invoice: {
        ...makeOrder().invoice,
        quoteStatus: "disetujui",
        quoteSentAt: T0.toISOString(),
        quoteRespondedAt: T0.toISOString(),
        tailoringFee: 500_000,
        shippingFee: 20_000,
        dpAmount: 250_000,
        dpDueAt: "2026-12-02T10:00:00.000Z",
        settlementTailoringAmount: 250_000,
        settlementTotalAmount: 270_000,
      },
      payments: [
        {
          id: "dp-legacy",
          stage: "dp",
          tailoringPortion: 250_000,
          shippingPortion: 0,
          totalAmount: 250_000,
          method: "qris",
          verificationStatus: "belum_unggah",
        },
      ],
    });
    assert.equal(allQuoteSectionsApproved(legacy), true);
    assert.equal(getQuoteStatuses(legacy).design, "disetujui");
    assert.equal(getQuoteStatuses(legacy).price, "disetujui");
  });
});

describe("Validasi jadwal penawaran", () => {
  const base = {
    today: T0,
    categoryId: "kebaya",
    standardLeadDays: 14,
    categoryLeadDays: { kebaya: 21 },
    blockedDates: [{ date: "2026-12-31", reason: "Libur akhir tahun" }],
    dailyTargetLimit: 1,
  };

  it("menolak tanggal yang terlalu cepat, tanggal libur, dan kapasitas penuh", () => {
    assert.equal(validateOfferedCompletionDate("2026-12-10", base).ok, false);
    assert.equal(validateOfferedCompletionDate("2026-12-31", base).ok, false);
    const full = validateOfferedCompletionDate("2026-12-24", {
      ...base,
      activeOrders: [
        {
          ...makeOrder(),
          id: "other",
          status: "dalam_produksi",
          estimatedCompletionDate: "2026-12-24",
        },
      ],
    });
    assert.equal(full.ok, false);
  });

  it("menerima tanggal yang memenuhi lead time dan kapasitas", () => {
    assert.equal(validateOfferedCompletionDate("2026-12-24", base).ok, true);
  });
});

describe("COD pelunasan", () => {
  it("menolak COD untuk pickup dan menerima COD hanya untuk pengiriman", () => {
    const quote = adminSendQuote(makeOrder("pickup"), { tailoringFee: 400_000 }, T0);
    assert.equal(quote.ok, true);
    if (!quote.ok) return;
    const pickup = customerRespondToQuote(quote.order, { decision: "approve" }, T0, 24);
    assert.equal(pickup.ok, true);
    if (!pickup.ok) return;
    assert.equal(adminMarkCodSettlement(pickup.order, {}, T0).ok, false);
  });
});

describe("Label terpusat", () => {
  it("memakai sub-status yang sama dari side panel sampai daftar admin", () => {
    const quoted = quotedOrder();
    const journey = getOrderJourney(quoted);
    assert.equal(journey.stageLabel, "Konfirmasi");
    assert.equal(journey.subStatus, "Menunggu Persetujuan Pelanggan");
  });

  it("mempertahankan chip DP Berhasil Dibayar setelah masuk Proses", () => {
    const approved = customerRespondToQuote(quotedOrder(), { decision: "approve" }, T0, 24);
    assert.equal(approved.ok, true);
    if (!approved.ok) return;
    const uploaded = customerUploadPaymentProof(
      approved.order,
      { stage: "dp", proofFileName: "dp.jpg", proofMimeType: "image/jpeg", proofSize: 10_000 },
      T0
    );
    assert.equal(uploaded.ok, true);
    if (!uploaded.ok) return;
    const verified: SubmittedOrder = {
      ...uploaded.order,
      status: "dalam_produksi",
      productionStage: "persiapan_bahan",
      payments: uploaded.order.payments.map((payment) =>
        payment.stage === "dp"
          ? { ...payment, verificationStatus: "terverifikasi" }
          : payment
      ),
    };
    const journey = getOrderJourney(verified);
    assert.equal(journey.stage, 4);
    assert.equal(journey.paymentChip, "DP Berhasil Dibayar");
    assert.equal(getActiveQuoteSections(verified).size, 3);
  });
});
