import { getLatestPaymentByStage, isPaymentVerified } from "./order-tracking.ts";
import type {
  PaymentRecord,
  PaymentStage,
  SubmittedOrder,
} from "./types/tailor.ts";

export type InvoiceVerificationTone = "info" | "warning" | "success" | "danger";

export type InvoiceVerificationBadge = {
  label: string;
  tone: InvoiceVerificationTone;
};

export type InvoicePaymentSummary = {
  totalAmount: number;
  paidAmount: number;
  remainingAmount: number;
  progressPercent: number;
  dpAmount: number;
  settlementAmount: number;
  shippingFee: number;
  dpVerified: boolean;
  settlementVerified: boolean;
};

export type InvoiceViewItem = {
  stage: PaymentStage;
  label: string;
  shortLabel: string;
  invoiceNumber: string;
  issuedAt?: string;
  amount: number;
  verified: boolean;
  status: InvoiceVerificationBadge;
};

export type InvoicePaymentView = {
  summary: InvoicePaymentSummary;
  activeInvoice: InvoiceViewItem | null;
  historyInvoices: InvoiceViewItem[];
  pendingSettlement: boolean;
};

export function getVerificationStatusBadge(
  record?: PaymentRecord
): InvoiceVerificationBadge {
  if (!record || record.verificationStatus === "belum_unggah") {
    return { label: "Belum Unggah Bukti", tone: "warning" };
  }
  if (record.verificationStatus === "menunggu_verifikasi_admin") {
    return { label: "Menunggu Verifikasi Admin", tone: "info" };
  }
  if (record.verificationStatus === "terverifikasi") {
    return { label: "Terverifikasi Admin", tone: "success" };
  }
  return { label: "Bukti Ditolak - Perlu Unggah Ulang", tone: "danger" };
}

export function getInvoicePaymentSummary(
  order: SubmittedOrder
): InvoicePaymentSummary {
  const tailoringFee = order.invoice.tailoringFee ?? 0;
  const dpAmount =
    order.invoice.dpAmount ??
    (tailoringFee > 0 ? Math.ceil(tailoringFee / 2) : 0);
  const settlementTailoringAmount =
    order.invoice.settlementTailoringAmount ?? Math.max(0, tailoringFee - dpAmount);
  const shippingFee =
    order.delivery.method === "pickup" ? 0 : (order.invoice.shippingFee ?? 0);
  const settlementAmount =
    order.invoice.settlementTotalAmount ??
    settlementTailoringAmount + shippingFee;
  const totalAmount = tailoringFee + shippingFee;
  const dpVerified = isPaymentVerified(order, "dp");
  const settlementVerified = isPaymentVerified(order, "pelunasan");
  const paidAmount =
    (dpVerified ? dpAmount : 0) + (settlementVerified ? settlementAmount : 0);
  const remainingAmount = Math.max(0, totalAmount - paidAmount);
  const progressPercent =
    totalAmount > 0
      ? Math.min(100, Math.max(0, Math.round((paidAmount / totalAmount) * 100)))
      : 0;

  return {
    totalAmount,
    paidAmount,
    remainingAmount,
    progressPercent,
    dpAmount,
    settlementAmount,
    shippingFee,
    dpVerified,
    settlementVerified,
  };
}

export function getInvoicePaymentView(order: SubmittedOrder): InvoicePaymentView {
  const summary = getInvoicePaymentSummary(order);
  const dpRecord = getLatestPaymentByStage(order, "dp");
  const settlementRecord = getLatestPaymentByStage(order, "pelunasan");

  let dpInvoice: InvoiceViewItem | null = null;
  if (order.invoice.quoteStatus === "disetujui" && order.invoice.dpAmount !== null) {
    const verified = isPaymentVerified(order, "dp");
    dpInvoice = {
      stage: "dp",
      label: "Invoice Uang Muka (DP 50%)",
      shortLabel: "DP 50%",
      invoiceNumber:
        order.invoice.dpInvoiceNumber || `INV-DP-${order.orderCode}`,
      issuedAt: order.invoice.dpIssuedAt,
      amount: order.invoice.dpAmount ?? summary.dpAmount,
      verified,
      status: getVerificationStatusBadge(dpRecord),
    };
  }

  let settlementInvoice: InvoiceViewItem | null = null;
  if (
    order.invoice.quoteStatus === "disetujui" &&
    order.invoice.settlementInvoiceNumber
  ) {
    const verified = isPaymentVerified(order, "pelunasan");
    settlementInvoice = {
      stage: "pelunasan",
      label: "Invoice Pelunasan",
      shortLabel: "Pelunasan",
      invoiceNumber: order.invoice.settlementInvoiceNumber,
      issuedAt: order.invoice.settlementIssuedAt,
      amount:
        order.invoice.settlementTotalAmount ?? summary.settlementAmount,
      verified,
      status: getVerificationStatusBadge(settlementRecord),
    };
  }

  const orderedInvoices = [dpInvoice, settlementInvoice].filter(
    (item): item is InvoiceViewItem => item !== null
  );
  const historyInvoices = orderedInvoices.filter((item) => item.verified);
  const activeInvoice =
    orderedInvoices.find((item) => !item.verified) ?? null;

  return {
    summary,
    activeInvoice,
    historyInvoices,
    pendingSettlement:
      order.invoice.quoteStatus === "disetujui" && settlementInvoice === null,
  };
}
