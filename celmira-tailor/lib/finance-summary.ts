import { getLatestPaymentByStage, isPaymentVerified } from "./order-tracking.ts";
import type { SubmittedOrder } from "@/lib/types/tailor";

export type FinancePeriodFilter = "hari_ini" | "minggu_ini" | "bulan_ini" | "tahun_ini" | "custom";

export type ExpenseCategory =
  | "Bahan Baku"
  | "Biaya Produksi"
  | "Ongkos Kirim"
  | "Operasional"
  | "Peralatan"
  | "Pemasaran"
  | "Lain-lain";

export type ExpensePaymentMethod = "Transfer" | "Tunai" | "QRIS";

export const EXPENSE_CATEGORIES: readonly ExpenseCategory[] = [
  "Bahan Baku",
  "Biaya Produksi",
  "Ongkos Kirim",
  "Operasional",
  "Peralatan",
  "Pemasaran",
  "Lain-lain",
] as const;

export const EXPENSE_PAYMENT_METHODS: readonly ExpensePaymentMethod[] = [
  "Transfer",
  "Tunai",
  "QRIS",
] as const;

export type ExpenseItem = {
  id: string;
  expenseCode: string;
  date: string; // YYYY-MM-DD
  description: string;
  category: ExpenseCategory;
  amount: number;
  method: ExpensePaymentMethod;
  note: string;
  proofName?: string;
  createdAt?: string;
  updatedAt?: string;
  deletedAt?: string | null;
};

export type FinancePaymentRecord = {
  id: string;
  invoiceNo: string;
  orderNumber: string;
  customerName: string;
  type: "DP" | "Pelunasan";
  date: string; // YYYY-MM-DD
  amount: number;
  method: string;
  status: "Terverifikasi" | "Menunggu Verifikasi" | "Ditolak";
  note?: string;
};

export type FinanceInvoiceRecord = {
  invoiceNo: string;
  dpInvoiceNo?: string;
  settlementInvoiceNo?: string;
  order: SubmittedOrder;
  date: string;
  total: number;
  paid: number;
  remaining: number;
  statusLabel: "Lunas" | "DP Dibayar" | "Belum Dibayar" | "Dibatalkan";
};

export type FinanceSankeyItem = {
  id: string;
  label: string;
  amount: number;
  color: string;
};

export type FinancePaymentOverrideMap = Record<
  string,
  { status: FinancePaymentRecord["status"]; note?: string }
>;

export type PeriodDateBounds = {
  from: string; // YYYY-MM-DD
  to: string; // YYYY-MM-DD
};

export type ComputeAdminFinanceParams = {
  orders: SubmittedOrder[];
  expenses: ExpenseItem[];
  paymentOverrides?: FinancePaymentOverrideMap;
  period: FinancePeriodFilter;
  customStart?: string;
  customEnd?: string;
  /** Saldo kas awal sebelum seluruh transaksi tercatat (default 0) */
  openingBalance?: number;
  /** True hanya pada mode pratinjau lokal development saat API belum terautentikasi */
  isSimulated?: boolean;
  now?: Date;
};

export type AdminFinanceSummary = {
  periodBounds: PeriodDateBounds;
  invoices: FinanceInvoiceRecord[];
  cancelledInvoices: FinanceInvoiceRecord[];
  payments: FinancePaymentRecord[];
  verifiedPayments: FinancePaymentRecord[];
  filteredExpenses: ExpenseItem[];
  activeExpenses: ExpenseItem[];
  openingBalance: number;
  dpIncome: number;
  settlementIncome: number;
  otherIncome: number;
  totalIncome: number;
  totalExpense: number;
  netProfit: number;
  cashBalance: number;
  totalUnpaid: number;
  expensesByCategory: Record<ExpenseCategory, number>;
  sankeyIncome: FinanceSankeyItem[];
  sankeyAllocations: FinanceSankeyItem[];
};

export function isValidIsoDateOnly(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export function formatRpSigned(value: number): string {
  const rounded = Math.round(value);
  if (rounded < 0) {
    return `-Rp ${Math.abs(rounded).toLocaleString("id-ID")}`;
  }
  return `Rp ${rounded.toLocaleString("id-ID")}`;
}

function toIsoDateLocal(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function resolveFinancePeriodBounds(
  period: FinancePeriodFilter,
  customStart?: string,
  customEnd?: string,
  now: Date = new Date()
): PeriodDateBounds {
  const today = toIsoDateLocal(now);

  if (period === "hari_ini") {
    return { from: today, to: today };
  }

  if (period === "minggu_ini") {
    const dayOfWeek = now.getDay(); // 0 = Minggu, 1 = Senin, ...
    const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMonday);
    const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6);
    return { from: toIsoDateLocal(monday), to: toIsoDateLocal(sunday) };
  }

  if (period === "bulan_ini") {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    return { from: toIsoDateLocal(start), to: toIsoDateLocal(end) };
  }

  if (period === "tahun_ini") {
    const start = new Date(now.getFullYear(), 0, 1);
    const end = new Date(now.getFullYear(), 11, 31);
    return { from: toIsoDateLocal(start), to: toIsoDateLocal(end) };
  }

  // custom
  const validStart = customStart && isValidIsoDateOnly(customStart) ? customStart : today;
  const validEnd = customEnd && isValidIsoDateOnly(customEnd) ? customEnd : validStart;
  return validStart <= validEnd
    ? { from: validStart, to: validEnd }
    : { from: validEnd, to: validStart };
}

function isDateWithinBounds(dateStr: string, bounds: PeriodDateBounds): boolean {
  const normalized = dateStr.slice(0, 10);
  if (!isValidIsoDateOnly(normalized)) return false;
  return normalized >= bounds.from && normalized <= bounds.to;
}

function isDateBeforeBounds(dateStr: string, bounds: PeriodDateBounds): boolean {
  const normalized = dateStr.slice(0, 10);
  if (!isValidIsoDateOnly(normalized)) return false;
  return normalized < bounds.from;
}

function resolvePaymentStatus(
  order: SubmittedOrder,
  stage: "dp" | "pelunasan",
  override?: { status: FinancePaymentRecord["status"]; note?: string }
): FinancePaymentRecord["status"] {
  if (override?.status) return override.status;
  if (isPaymentVerified(order, stage)) return "Terverifikasi";
  const record = getLatestPaymentByStage(order, stage);
  if (record?.verificationStatus === "ditolak") return "Ditolak";
  return "Menunggu Verifikasi";
}

/**
 * Satu sumber perhitungan terpusat untuk seluruh Overview Keuangan:
 * kartu KPI, Diagram Sankey, Laporan Keuangan, Invoice, Pembayaran, Pemasukan, dan Pengeluaran.
 *
 * Aturan akuntansi:
 * 1. Pesanan berstatus "dibatalkan" dikecualikan dari seluruh perhitungan.
 * 2. Pemasukan dihitung berdasarkan status pembayaran terverifikasi (isPaymentVerified).
 * 3. Pengeluaran hanya diambil dari catatan aktif (deletedAt == null) pada section Pengeluaran.
 * 4. Filter periode menyaring transaksi pemasukan & pengeluaran; transaksi sebelum awal periode
 *    membentuk saldo awal periode (openingBalance).
 * 5. Laba Bersih = totalIncome - totalExpense (boleh negatif bila defisit).
 * 6. Saldo Kas = openingBalance + netProfit (TIDAK dipotong menjadi 0 bila defisit).
 */
export function computeAdminFinanceSummary({
  orders,
  expenses,
  paymentOverrides = {},
  period,
  customStart,
  customEnd,
  openingBalance = 0,
  isSimulated = false,
  now = new Date(),
}: ComputeAdminFinanceParams): AdminFinanceSummary {
  const periodBounds = resolveFinancePeriodBounds(period, customStart, customEnd, now);

  // 1. Filter pesanan aktif (kecualikan pesanan dibatalkan)
  const validOrders = orders.filter((order) => order.status !== "dibatalkan");

  // 2. Turunkan daftar Invoice & Pembayaran dari pesanan yang tidak dibatalkan
  const allPayments: FinancePaymentRecord[] = [];
  const allInvoices: FinanceInvoiceRecord[] = [];

  for (const order of validOrders) {
    const tailoringFee = order.invoice.tailoringFee ?? 0;
    const shippingFee = order.invoice.shippingFee ?? 0;
    const dpAmount = order.invoice.dpAmount ?? 0;
    const settlementTotal =
      order.invoice.settlementTotalAmount ??
      (tailoringFee > 0 ? Math.max(0, tailoringFee - dpAmount) + shippingFee : 0);

    const invNo = order.invoice.dpInvoiceNumber || `INV-${order.orderCode || order.id}`;
    const dpRecord = getLatestPaymentByStage(order, "dp");
    const settlementRecord = getLatestPaymentByStage(order, "pelunasan");

    const dpId = `PAY-DP-${order.id}`;
    const finId = `PAY-FIN-${order.id}`;
    const dpOverride = paymentOverrides[dpId];
    const finOverride = paymentOverrides[finId];

    const dpStatus = resolvePaymentStatus(order, "dp", dpOverride);
    const finStatus = resolvePaymentStatus(order, "pelunasan", finOverride);

    const dpValue = dpRecord?.totalAmount ?? dpAmount;
    const finValue = settlementRecord?.totalAmount ?? settlementTotal;

    const dpDate = (
      dpRecord?.verifiedAt ||
      dpRecord?.proofUploadedAt ||
      order.invoice.dpIssuedAt ||
      order.createdAt
    ).slice(0, 10);

    const finDate = (
      settlementRecord?.verifiedAt ||
      settlementRecord?.proofUploadedAt ||
      order.invoice.settlementIssuedAt ||
      order.updatedAt
    ).slice(0, 10);

    if (dpValue > 0) {
      allPayments.push({
        id: dpId,
        invoiceNo: invNo,
        orderNumber: order.orderCode || order.id,
        customerName: order.customer.fullName,
        type: "DP",
        date: dpDate,
        amount: dpValue,
        method: dpRecord?.method ? dpRecord.method.toUpperCase() : "QRIS",
        status: dpStatus,
        note: dpOverride?.note ?? dpRecord?.adminNote,
      });
    }

    if (finValue > 0) {
      allPayments.push({
        id: finId,
        invoiceNo: order.invoice.settlementInvoiceNumber || invNo,
        orderNumber: order.orderCode || order.id,
        customerName: order.customer.fullName,
        type: "Pelunasan",
        date: finDate,
        amount: finValue,
        method:
          order.delivery.settlementMethod ??
          (settlementRecord?.method ? settlementRecord.method.toUpperCase() : "Transfer"),
        status: finStatus,
        note: finOverride?.note ?? settlementRecord?.adminNote,
      });
    }

    if (tailoringFee > 0) {
      const total = tailoringFee + shippingFee;
      const dpPaid = dpStatus === "Terverifikasi" ? dpValue : 0;
      const finPaid = finStatus === "Terverifikasi" ? finValue : 0;
      const paid = Math.min(total, dpPaid + finPaid);
      const remaining = Math.max(0, total - paid);
      const statusLabel: FinanceInvoiceRecord["statusLabel"] =
        remaining === 0 && total > 0
          ? "Lunas"
          : paid > 0
            ? "DP Dibayar"
            : "Belum Dibayar";

      allInvoices.push({
        invoiceNo: invNo,
        dpInvoiceNo: order.invoice.dpInvoiceNumber || undefined,
        settlementInvoiceNo: order.invoice.settlementInvoiceNumber || undefined,
        order,
        date: (order.invoice.dpIssuedAt || order.createdAt).slice(0, 10),
        total,
        paid,
        remaining,
        statusLabel,
      });
    }
  }

  // 2b. Arsip invoice pesanan yang dibatalkan (terpisah dari invoices aktif & tidak masuk perhitungan kas/piutang)
  const cancelledInvoices: FinanceInvoiceRecord[] = [];
  for (const order of orders) {
    if (order.status !== "dibatalkan") continue;
    const tailoringFee = order.invoice.tailoringFee ?? 0;
    const shippingFee = order.invoice.shippingFee ?? 0;
    if (tailoringFee <= 0 && !order.invoice.dpInvoiceNumber) continue;

    const invNo = order.invoice.dpInvoiceNumber || `INV-${order.orderCode || order.id}`;
    cancelledInvoices.push({
      invoiceNo: invNo,
      dpInvoiceNo: order.invoice.dpInvoiceNumber || undefined,
      settlementInvoiceNo: order.invoice.settlementInvoiceNumber || undefined,
      order,
      date: (order.invoice.dpIssuedAt || order.createdAt).slice(0, 10),
      total: tailoringFee + shippingFee,
      paid: 0,
      remaining: 0,
      statusLabel: "Dibatalkan",
    });
  }

  // 3. Filter pengeluaran aktif (kecualikan yang sudah soft delete)
  const activeExpenses = expenses.filter((exp) => !exp.deletedAt && exp.amount > 0);

  // 4. Terapkan filter periode ke pembayaran terverifikasi, invoice, & pengeluaran
  const allVerifiedPayments = allPayments.filter((p) => p.status === "Terverifikasi");

  const periodVerifiedPayments = allVerifiedPayments.filter((p) =>
    isDateWithinBounds(p.date, periodBounds)
  );
  const periodExpenses = activeExpenses.filter((e) =>
    isDateWithinBounds(e.date, periodBounds)
  );
  const periodInvoices = allInvoices.filter((inv) =>
    isDateWithinBounds(inv.date, periodBounds)
  );

  // 5. Hitung saldo awal periode (saldo awal dasar + transaksi terverifikasi sebelum tanggal mulai periode)
  const priorIncome = allVerifiedPayments
    .filter((p) => isDateBeforeBounds(p.date, periodBounds))
    .reduce((sum, p) => sum + p.amount, 0);
  const priorExpense = activeExpenses
    .filter((e) => isDateBeforeBounds(e.date, periodBounds))
    .reduce((sum, e) => sum + e.amount, 0);
  const effectiveOpeningBalance = openingBalance + priorIncome - priorExpense;

  // 6. Hitung pemasukan periode (fallback simulasi HANYA saat isSimulated && belum ada pembayaran terverifikasi)
  const rawDpIncome = periodVerifiedPayments
    .filter((p) => p.type === "DP")
    .reduce((sum, p) => sum + p.amount, 0);
  const rawSettlementIncome = periodVerifiedPayments
    .filter((p) => p.type === "Pelunasan")
    .reduce((sum, p) => sum + p.amount, 0);

  const useSimulatedIncomeFallback = isSimulated && allVerifiedPayments.length === 0;
  const dpIncome = useSimulatedIncomeFallback ? 4_250_000 : rawDpIncome;
  const settlementIncome = useSimulatedIncomeFallback ? 3_850_000 : rawSettlementIncome;
  const otherIncome = useSimulatedIncomeFallback ? 650_000 : 0;

  const totalIncome = dpIncome + settlementIncome + otherIncome;

  // 7. Hitung pengeluaran periode dari section Pengeluaran (dijamin setiap transaksi dihitung 1x)
  const expensesByCategory: Record<ExpenseCategory, number> = {
    "Bahan Baku": 0,
    "Biaya Produksi": 0,
    "Ongkos Kirim": 0,
    Operasional: 0,
    Peralatan: 0,
    Pemasaran: 0,
    "Lain-lain": 0,
  };

  let totalExpense = 0;
  for (const exp of periodExpenses) {
    expensesByCategory[exp.category] += exp.amount;
    totalExpense += exp.amount;
  }

  // 8. Laba Bersih & Saldo Kas (TIDAK di-clamp ke 0; nilai negatif tetap ditampilkan jujur)
  const netProfit = totalIncome - totalExpense;
  const cashBalance = effectiveOpeningBalance + netProfit;
  const totalUnpaid = periodInvoices.reduce((sum, inv) => sum + inv.remaining, 0);

  // 9. Susun aliran Sankey dari hasil perhitungan tunggal
  const sankeyIncome: FinanceSankeyItem[] = [
    { id: "dp", label: "Pembayaran DP", amount: dpIncome, color: "#493326" },
    { id: "pelunasan", label: "Pembayaran Pelunasan", amount: settlementIncome, color: "#7D6658" },
    { id: "lainnya", label: "Pemasukan Lainnya", amount: otherIncome, color: "#B8A99A" },
  ];

  const sankeyAllocations: FinanceSankeyItem[] = [
    { id: "bahan", label: "Biaya Bahan Baku", amount: expensesByCategory["Bahan Baku"], color: "#C99D94" },
    { id: "produksi", label: "Biaya Produksi", amount: expensesByCategory["Biaya Produksi"], color: "#C99D94" },
    { id: "ongkir", label: "Ongkos Kirim", amount: expensesByCategory["Ongkos Kirim"], color: "#C99D94" },
    { id: "operasional", label: "Operasional", amount: expensesByCategory.Operasional, color: "#B8A99A" },
    { id: "pemasaran", label: "Pemasaran", amount: expensesByCategory.Pemasaran, color: "#B8A99A" },
    {
      id: "lain-exp",
      label: "Pengeluaran Lainnya",
      amount: expensesByCategory.Peralatan + expensesByCategory["Lain-lain"],
      color: "#B8A99A",
    },
    { id: "kas", label: "Sisa Kas", amount: cashBalance, color: "#91A99A" },
  ];

  return {
    periodBounds,
    invoices: periodInvoices,
    cancelledInvoices,
    payments: allPayments,
    verifiedPayments: periodVerifiedPayments,
    filteredExpenses: periodExpenses,
    activeExpenses,
    openingBalance: effectiveOpeningBalance,
    dpIncome,
    settlementIncome,
    otherIncome,
    totalIncome,
    totalExpense,
    netProfit,
    cashBalance,
    totalUnpaid,
    expensesByCategory,
    sankeyIncome,
    sankeyAllocations,
  };
}
