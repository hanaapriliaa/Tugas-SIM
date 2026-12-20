import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  getInvoicePaymentSummary,
  getInvoicePaymentView,
  getVerificationStatusBadge,
} from "../lib/invoice-payment-view.ts";
import type {
  PaymentRecord,
  PaymentStage,
  PaymentVerificationStatus,
  SubmittedOrder,
} from "../lib/types/tailor.ts";

function makePayment(
  stage: PaymentStage,
  verificationStatus: PaymentVerificationStatus,
  overrides: Partial<PaymentRecord> = {}
): PaymentRecord {
  return {
    id: `pay-${stage}-${verificationStatus}`,
    stage,
    tailoringPortion: 0,
    shippingPortion: 0,
    totalAmount: 0,
    method: "qris",
    verificationStatus,
    ...overrides,
  };
}

function makeOrder(overrides: {
  quoteStatus?: SubmittedOrder["invoice"]["quoteStatus"];
  tailoringFee?: number | null;
  dpAmount?: number | null;
  settlementTailoringAmount?: number | null;
  settlementTotalAmount?: number | null;
  shippingFee?: number | null;
  settlementInvoiceNumber?: string;
  deliveryMethod?: SubmittedOrder["delivery"]["method"];
  payments?: PaymentRecord[];
}): SubmittedOrder {
  const {
    quoteStatus = "disetujui",
    tailoringFee = 500000,
    dpAmount = 250000,
    settlementTailoringAmount = 250000,
    settlementTotalAmount = 300000,
    shippingFee = 50000,
    settlementInvoiceNumber,
    deliveryMethod = "shipping",
    payments = [],
  } = overrides;

  return {
    id: "ord-test",
    orderCode: "CT-20261220-TEST",
    invoice: {
      quoteStatus,
      tailoringFee,
      shippingFee,
      dpInvoiceNumber:
        quoteStatus === "disetujui" ? "INV-DP-CT-20261220-TEST" : undefined,
      dpIssuedAt: quoteStatus === "disetujui" ? "2026-12-20T10:00:00.000Z" : undefined,
      dpAmount,
      dpDueAt: null,
      settlementInvoiceNumber,
      settlementTailoringAmount,
      settlementTotalAmount,
    },
    delivery: { method: deliveryMethod },
    payments,
  } as unknown as SubmittedOrder;
}

describe("Tampilan Invoice & Pembayaran /track", () => {
  it("menghitung ringkasan Total Biaya, Sudah Dibayar, Sisa Tagihan, dan progres", () => {
    const unpaid = getInvoicePaymentSummary(
      makeOrder({
        tailoringFee: 500000,
        dpAmount: 250000,
        settlementTailoringAmount: 250000,
        shippingFee: 50000,
        settlementTotalAmount: 300000,
      })
    );
    assert.equal(unpaid.totalAmount, 550000);
    assert.equal(unpaid.paidAmount, 0);
    assert.equal(unpaid.remainingAmount, 550000);
    assert.equal(unpaid.progressPercent, 0);

    const dpPaid = getInvoicePaymentSummary(
      makeOrder({
        payments: [makePayment("dp", "terverifikasi", { totalAmount: 250000 })],
      })
    );
    assert.equal(dpPaid.paidAmount, 250000);
    assert.equal(dpPaid.remainingAmount, 300000);
    assert.equal(dpPaid.progressPercent, 45);

    const lunas = getInvoicePaymentSummary(
      makeOrder({
        payments: [
          makePayment("dp", "terverifikasi", { totalAmount: 250000 }),
          makePayment("pelunasan", "terverifikasi", { totalAmount: 300000 }),
        ],
      })
    );
    assert.equal(lunas.paidAmount, 550000);
    assert.equal(lunas.remainingAmount, 0);
    assert.equal(lunas.progressPercent, 100);
  });

  it("tidak menagih ongkir untuk pengambilan sendiri di butik", () => {
    const pickup = getInvoicePaymentSummary(
      makeOrder({
        deliveryMethod: "pickup",
        shippingFee: 75000,
        tailoringFee: 400000,
        dpAmount: 200000,
        settlementTailoringAmount: 200000,
        settlementTotalAmount: 200000,
        payments: [makePayment("dp", "terverifikasi")],
      })
    );
    assert.equal(pickup.shippingFee, 0);
    assert.equal(pickup.totalAmount, 400000);
    assert.equal(pickup.paidAmount, 200000);
    assert.equal(pickup.remainingAmount, 200000);
    assert.equal(pickup.progressPercent, 50);
  });

  it("menampilkan invoice DP aktif di atas dan riwayat kosong saat belum dibayar", () => {
    const view = getInvoicePaymentView(makeOrder({ payments: [] }));
    assert.equal(view.activeInvoice?.stage, "dp");
    assert.equal(view.activeInvoice?.invoiceNumber, "INV-DP-CT-20261220-TEST");
    assert.equal(view.historyInvoices.length, 0);
    assert.equal(view.pendingSettlement, true);
  });

  it("memindahkan invoice DP yang selesai ke Riwayat Pembayaran dan menandai pelunasan belum terbit", () => {
    const view = getInvoicePaymentView(
      makeOrder({
        payments: [makePayment("dp", "terverifikasi")],
      })
    );
    assert.equal(view.activeInvoice, null);
    assert.equal(view.historyInvoices.length, 1);
    assert.equal(view.historyInvoices[0].stage, "dp");
    assert.equal(view.historyInvoices[0].verified, true);
    assert.equal(view.historyInvoices[0].status.label, "Terverifikasi Admin");
    assert.equal(view.pendingSettlement, true);
  });

  it("menjadikan invoice pelunasan sebagai invoice aktif setelah diterbitkan", () => {
    const view = getInvoicePaymentView(
      makeOrder({
        settlementInvoiceNumber: "INV-LN-CT-20261220-TEST",
        payments: [makePayment("dp", "terverifikasi")],
      })
    );
    assert.equal(view.activeInvoice?.stage, "pelunasan");
    assert.equal(view.activeInvoice?.invoiceNumber, "INV-LN-CT-20261220-TEST");
    assert.equal(view.activeInvoice?.amount, 300000);
    assert.deepEqual(
      view.historyInvoices.map((item) => item.stage),
      ["dp"]
    );
    assert.equal(view.pendingSettlement, false);
  });

  it("menampilkan kedua invoice selesai di Riwayat Pembayaran setelah pelunasan terverifikasi", () => {
    const view = getInvoicePaymentView(
      makeOrder({
        settlementInvoiceNumber: "INV-LN-CT-20261220-TEST",
        payments: [
          makePayment("dp", "terverifikasi"),
          makePayment("pelunasan", "terverifikasi"),
        ],
      })
    );
    assert.equal(view.activeInvoice, null);
    assert.deepEqual(
      view.historyInvoices.map((item) => item.stage),
      ["dp", "pelunasan"]
    );
    assert.equal(view.pendingSettlement, false);
  });

  it("tidak menampilkan invoice sebelum penawaran disetujui", () => {
    const view = getInvoicePaymentView(
      makeOrder({ quoteStatus: "menunggu_persetujuan", payments: [] })
    );
    assert.equal(view.activeInvoice, null);
    assert.equal(view.historyInvoices.length, 0);
    assert.equal(view.pendingSettlement, false);
  });

  it("memetakan status verifikasi bukti pembayaran ke badge yang jelas", () => {
    assert.equal(getVerificationStatusBadge(undefined).label, "Belum Unggah Bukti");
    assert.equal(
      getVerificationStatusBadge(makePayment("dp", "menunggu_verifikasi_admin")).label,
      "Menunggu Verifikasi Admin"
    );
    assert.equal(
      getVerificationStatusBadge(makePayment("dp", "terverifikasi")).label,
      "Terverifikasi Admin"
    );
    assert.equal(
      getVerificationStatusBadge(makePayment("pelunasan", "ditolak")).tone,
      "danger"
    );
  });
});
