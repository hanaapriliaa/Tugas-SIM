"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Download,
  FileText,
  Plus,
  Printer,
  Receipt,
  Search,
  Trash2,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { CashFlowSankey, type SankeyFlowItem } from "@/components/admin/finance/CashFlowSankey";
import { SIMULATED_ADMIN_ORDERS } from "@/lib/admin-order-simulation";
import { fetchAdminOrdersApi } from "@/lib/orders-client";
import type { SubmittedOrder } from "@/lib/types/tailor";

type FinanceTab =
  | "overview"
  | "invoice"
  | "pembayaran"
  | "pemasukan"
  | "pengeluaran";

type PeriodFilter = "hari_ini" | "minggu_ini" | "bulan_ini" | "tahun_ini" | "custom";

type ExpenseCategory =
  | "Bahan Baku"
  | "Biaya Produksi"
  | "Ongkos Kirim"
  | "Operasional"
  | "Peralatan"
  | "Pemasaran"
  | "Lain-lain";

type ExpenseItem = {
  id: string;
  date: string;
  description: string;
  category: ExpenseCategory;
  amount: number;
  method: string;
  note: string;
  proofName?: string;
};

type PaymentRecord = {
  id: string;
  invoiceNo: string;
  orderNumber: string;
  customerName: string;
  type: "DP" | "Pelunasan";
  date: string;
  amount: number;
  method: string;
  status: "Terverifikasi" | "Menunggu Verifikasi" | "Ditolak";
  note?: string;
};

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  "Bahan Baku",
  "Biaya Produksi",
  "Ongkos Kirim",
  "Operasional",
  "Peralatan",
  "Pemasaran",
  "Lain-lain",
];

const INITIAL_EXPENSES: ExpenseItem[] = [
  {
    id: "EXP-001",
    date: "2026-12-15",
    description: "Pembelian Kain Brokat & Satin",
    category: "Bahan Baku",
    amount: 1450000,
    method: "Transfer",
    note: "Stok kain kebaya & gamis bulan Desember",
    proofName: "nota-kain-des.jpg",
  },
  {
    id: "EXP-002",
    date: "2026-12-16",
    description: "Upah Jahit & Payet Tim Produksi",
    category: "Biaya Produksi",
    amount: 950000,
    method: "Transfer",
    note: "Batch minggu ke-2",
  },
  {
    id: "EXP-003",
    date: "2026-12-17",
    description: "Listrik & Perlengkapan Kemasan",
    category: "Operasional",
    amount: 320000,
    method: "Tunai",
    note: "Box & hangtag Celmira",
  },
];

function formatRp(value: number): string {
  return `Rp ${Math.round(value).toLocaleString("id-ID")}`;
}

export function AdminFinanceWorkspace() {
  const [activeTab, setActiveTab] = useState<FinanceTab>("overview");
  const [period, setPeriod] = useState<PeriodFilter>("bulan_ini");
  const [customStart, setCustomStart] = useState("2026-12-01");
  const [customEnd, setCustomEnd] = useState("2026-12-31");

  const [orders, setOrders] = useState<SubmittedOrder[]>([]);
  const [isSimulated, setIsSimulated] = useState(false);

  const [invoiceSearch, setInvoiceSearch] = useState("");
  const [invoiceFilter, setInvoiceFilter] = useState<string>("semua");
  const [selectedInvoiceOrder, setSelectedInvoiceOrder] = useState<SubmittedOrder | null>(null);

  const [paymentOverrides, setPaymentOverrides] = useState<
    Record<string, { status: PaymentRecord["status"]; note?: string }>
  >({});

  const [expenses, setExpenses] = useState<ExpenseItem[]>(INITIAL_EXPENSES);
  const [expDate, setExpDate] = useState("2026-12-17");
  const [expDesc, setExpDesc] = useState("");
  const [expCat, setExpCat] = useState<ExpenseCategory>("Bahan Baku");
  const [expAmount, setExpAmount] = useState("");
  const [expMethod, setExpMethod] = useState("Transfer");
  const [expNote, setExpNote] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await fetchAdminOrdersApi();
        if (active) {
          setOrders(data.orders);
          setIsSimulated(false);
        }
      } catch {
        if (active && process.env.NODE_ENV === "development") {
          setOrders(SIMULATED_ADMIN_ORDERS);
          setIsSimulated(true);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Derive invoices from orders that have an invoice tailoringFee > 0
  const invoices = useMemo(() => {
    return orders
      .filter((o) => (o.invoice.tailoringFee ?? 0) > 0)
      .map((o) => {
        const total = (o.invoice.tailoringFee ?? 0) + (o.invoice.shippingFee ?? 0);
        const dpPaid =
          o.status === "dalam_produksi" ||
          o.status === "selesai_jahit_menunggu_pelunasan" ||
          o.status === "menunggu_verifikasi_pelunasan" ||
          o.status === "siap_diambil_atau_dikirim" ||
          o.status === "dalam_pengiriman" ||
          o.status === "selesai"
            ? (o.invoice.dpAmount ?? 0)
            : 0;
        const finalPaid = o.status === "selesai" ? (o.invoice.settlementTotalAmount ?? 0) : 0;
        const paid = dpPaid + finalPaid;
        const remaining = Math.max(0, total - paid);
        const statusLabel =
          remaining === 0 && total > 0
            ? "Lunas"
            : paid > 0
              ? "DP Dibayar"
              : "Belum Dibayar";
        return {
          invoiceNo: o.invoice.dpInvoiceNumber || `INV-${o.id}`,
          order: o,
          total,
          paid,
          remaining,
          statusLabel,
        };
      });
  }, [orders]);

  // Derive payment records from orders (DP + Pelunasan)
  const payments = useMemo<PaymentRecord[]>(() => {
    const list: PaymentRecord[] = [];
    for (const o of orders) {
      const invNo = o.invoice.dpInvoiceNumber || `INV-${o.id}`;
      if ((o.invoice.dpAmount ?? 0) > 0) {
        const dpId = `PAY-DP-${o.id}`;
        const override = paymentOverrides[dpId];
        const isDpVerified =
          o.status === "dalam_produksi" ||
          o.status === "selesai_jahit_menunggu_pelunasan" ||
          o.status === "menunggu_verifikasi_pelunasan" ||
          o.status === "siap_diambil_atau_dikirim" ||
          o.status === "dalam_pengiriman" ||
          o.status === "selesai";
        list.push({
          id: dpId,
          invoiceNo: invNo,
          orderNumber: o.id,
          customerName: o.customer.fullName,
          type: "DP",
          date: (o.invoice.dpIssuedAt || o.createdAt).slice(0, 10),
          amount: o.invoice.dpAmount ?? 0,
          method: "Transfer",
          status: override?.status ?? (isDpVerified ? "Terverifikasi" : "Menunggu Verifikasi"),
          note: override?.note,
        });
      }
      if ((o.invoice.settlementTotalAmount ?? 0) > 0) {
        const finId = `PAY-FIN-${o.id}`;
        const override = paymentOverrides[finId];
        const isFinVerified = o.status === "selesai";
        list.push({
          id: finId,
          invoiceNo: o.invoice.settlementInvoiceNumber || invNo,
          orderNumber: o.id,
          customerName: o.customer.fullName,
          type: "Pelunasan",
          date: (o.invoice.settlementIssuedAt || o.updatedAt).slice(0, 10),
          amount: o.invoice.settlementTotalAmount ?? 0,
          method: o.delivery.settlementMethod ?? "Transfer",
          status: override?.status ?? (isFinVerified ? "Terverifikasi" : "Menunggu Verifikasi"),
          note: override?.note,
        });
      }
    }
    return list;
  }, [orders, paymentOverrides]);

  const verifiedPayments = useMemo(
    () => payments.filter((p) => p.status === "Terverifikasi"),
    [payments]
  );

  const dpIncome = useMemo(
    () =>
      verifiedPayments
        .filter((p) => p.type === "DP")
        .reduce((sum, p) => sum + p.amount, 0) || (isSimulated ? 4250000 : 0),
    [verifiedPayments, isSimulated]
  );

  const settlementIncome = useMemo(
    () =>
      verifiedPayments
        .filter((p) => p.type === "Pelunasan")
        .reduce((sum, p) => sum + p.amount, 0) || (isSimulated ? 3850000 : 0),
    [verifiedPayments, isSimulated]
  );

  const otherIncome = isSimulated ? 650000 : 0;
  const totalIncome = dpIncome + settlementIncome + otherIncome;
  const totalExpense = expenses.reduce((sum, e) => sum + e.amount, 0);
  const netProfit = totalIncome - totalExpense;
  const cashBalance = Math.max(0, netProfit);
  const totalUnpaid = invoices.reduce((sum, inv) => sum + inv.remaining, 0);

  const sankeyIncome: SankeyFlowItem[] = [
    { id: "dp", label: "Pembayaran DP", amount: dpIncome, color: "#6e4f3a" },
    { id: "pelunasan", label: "Pembayaran Pelunasan", amount: settlementIncome, color: "#8c6b54" },
    { id: "lainnya", label: "Pemasukan Lainnya", amount: otherIncome, color: "#b59680" },
  ];

  const expenseByCat = (cat: ExpenseCategory) =>
    expenses.filter((e) => e.category === cat).reduce((s, e) => s + e.amount, 0);

  const sankeyAllocations: SankeyFlowItem[] = [
    { id: "bahan", label: "Biaya Bahan Baku", amount: expenseByCat("Bahan Baku"), color: "#a14d43" },
    { id: "produksi", label: "Biaya Produksi", amount: expenseByCat("Biaya Produksi"), color: "#b86b52" },
    { id: "ongkir", label: "Ongkos Kirim", amount: expenseByCat("Ongkos Kirim"), color: "#c98b63" },
    { id: "operasional", label: "Operasional", amount: expenseByCat("Operasional"), color: "#7a685b" },
    { id: "pemasaran", label: "Pemasaran", amount: expenseByCat("Pemasaran"), color: "#9c8370" },
    {
      id: "lain-exp",
      label: "Pengeluaran Lainnya",
      amount: expenseByCat("Peralatan") + expenseByCat("Lain-lain"),
      color: "#b8a394",
    },
    { id: "kas", label: "Sisa Kas", amount: cashBalance, color: "#3d6b52" },
  ];

  const filteredInvoices = invoices.filter((inv) => {
    const matchesSearch =
      !invoiceSearch.trim() ||
      inv.invoiceNo.toLowerCase().includes(invoiceSearch.toLowerCase()) ||
      inv.order.id.toLowerCase().includes(invoiceSearch.toLowerCase()) ||
      inv.order.customer.fullName.toLowerCase().includes(invoiceSearch.toLowerCase());
    const matchesStatus =
      invoiceFilter === "semua" || inv.statusLabel.toLowerCase() === invoiceFilter;
    return matchesSearch && matchesStatus;
  });

  function handleAddExpense(e: React.FormEvent) {
    e.preventDefault();
    const numeric = Number(expAmount.replace(/\D/g, ""));
    if (!expDesc.trim() || !numeric) return;
    setExpenses((prev) => [
      {
        id: `EXP-${String(prev.length + 1).padStart(3, "0")}`,
        date: expDate,
        description: expDesc.trim(),
        category: expCat,
        amount: numeric,
        method: expMethod,
        note: expNote.trim(),
      },
      ...prev,
    ]);
    setExpDesc("");
    setExpAmount("");
    setExpNote("");
  }

  const tabs: Array<{ id: FinanceTab; label: string }> = [
    { id: "overview", label: "Overview Keuangan" },
    { id: "invoice", label: "Invoice" },
    { id: "pembayaran", label: "Pembayaran" },
    { id: "pemasukan", label: "Pemasukan" },
    { id: "pengeluaran", label: "Pengeluaran" },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          Kelola invoice, pembayaran, pemasukan, pengeluaran, dan laporan keuangan Celmira.
        </p>
        {isSimulated ? (
          <span className="rounded-full border border-cocoa/20 bg-ivory px-3 py-1 text-[0.6875rem] font-medium text-cocoa">
            Mode Pratinjau Lokal (Data Simulasi)
          </span>
        ) : null}
      </div>

      {/* Sub-tab navigasi */}
      <div className="flex flex-wrap gap-2 border-b border-cocoa/12 pb-3">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-medium transition-all ${
                active
                  ? "bg-espresso text-ivory shadow-2xs"
                  : "border border-cocoa/20 bg-ivory text-espresso hover:border-espresso"
              }`}
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              type="button"
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* 1. OVERVIEW KEUANGAN */}
      {activeTab === "overview" ? (
        <div className="flex flex-col gap-6">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: "hari_ini", label: "Hari ini" },
                { id: "minggu_ini", label: "Minggu ini" },
                { id: "bulan_ini", label: "Bulan ini" },
                { id: "tahun_ini", label: "Tahun ini" },
                { id: "custom", label: "Custom" },
              ] as const
            ).map((p) => (
              <button
                className={`cursor-pointer rounded-full border px-3 py-1 text-xs transition-colors ${
                  period === p.id
                    ? "border-espresso bg-espresso text-ivory"
                    : "border-cocoa/20 bg-ivory text-espresso hover:border-espresso"
                }`}
                key={p.id}
                onClick={() => setPeriod(p.id)}
                type="button"
              >
                {p.label}
              </button>
            ))}
            {period === "custom" ? (
              <div className="flex items-center gap-2 text-xs">
                <input
                  className="rounded-lg border border-cocoa/25 bg-ivory px-2.5 py-1"
                  onChange={(e) => setCustomStart(e.target.value)}
                  type="date"
                  value={customStart}
                />
                <span>–</span>
                <input
                  className="rounded-lg border border-cocoa/25 bg-ivory px-2.5 py-1"
                  onChange={(e) => setCustomEnd(e.target.value)}
                  type="date"
                  value={customEnd}
                />
              </div>
            ) : null}
          </div>

          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { label: "Total Pemasukan", val: formatRp(totalIncome), icon: TrendingUp },
              { label: "Total Pengeluaran", val: formatRp(totalExpense), icon: TrendingDown },
              { label: "Saldo Kas", val: formatRp(cashBalance), icon: Wallet },
              { label: "Tagihan Belum Dibayar", val: formatRp(totalUnpaid), icon: Receipt },
              { label: "Total Invoice", val: String(invoices.length), icon: FileText },
              { label: "Keuntungan Bersih", val: formatRp(netProfit), icon: CheckCircle2 },
            ].map((c) => {
              const Icon = c.icon;
              return (
                <article
                  className="rounded-2xl border border-cocoa/15 bg-ivory p-4 shadow-2xs"
                  key={c.label}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-muted">{c.label}</span>
                    <Icon className="h-4 w-4 text-cocoa" />
                  </div>
                  <p className="mt-2 font-[family-name:var(--font-display)] text-2xl text-espresso">
                    {c.val}
                  </p>
                </article>
              );
            })}
          </section>

          <CashFlowSankey
            allocations={sankeyAllocations}
            incomeSources={sankeyIncome}
            totalIncome={totalIncome}
          />

          {/* Laporan Keuangan (dipindahkan ke Overview Keuangan) */}
          <section
            aria-labelledby="finance-report-heading"
            className="flex flex-col gap-4 rounded-2xl border border-cocoa/15 bg-ivory p-5 shadow-2xs sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cocoa/12 pb-4">
              <div>
                <h3
                  className="font-[family-name:var(--font-display)] text-lg text-espresso"
                  id="finance-report-heading"
                >
                  Laporan Keuangan
                </h3>
                <p className="text-xs text-muted">
                  Ringkasan arus kas dan keuntungan bersih berdasarkan transaksi tercatat.
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-cocoa/25 px-3.5 py-1.5 text-xs font-medium text-espresso transition-colors hover:bg-cream"
                  onClick={() => window.print()}
                  type="button"
                >
                  <Download className="h-3.5 w-3.5" />
                  Cetak / PDF
                </button>
              </div>
            </div>
            <dl className="divide-y divide-cocoa/10 text-xs sm:text-sm">
              <div className="flex justify-between py-2.5">
                <dt className="text-muted">Total Pemasukan</dt>
                <dd className="font-semibold text-espresso">{formatRp(totalIncome)}</dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-muted">Total Pengeluaran</dt>
                <dd className="font-semibold text-espresso">{formatRp(totalExpense)}</dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-muted">Keuntungan Bersih</dt>
                <dd className="font-semibold text-espresso">{formatRp(netProfit)}</dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-muted">Jumlah Invoice</dt>
                <dd className="font-medium text-espresso">{invoices.length}</dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-muted">Tagihan Belum Lunas</dt>
                <dd className="font-medium text-espresso">{formatRp(totalUnpaid)}</dd>
              </div>
            </dl>
          </section>
        </div>
      ) : null}

      {/* 2. INVOICE */}
      {activeTab === "invoice" ? (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
              <input
                className="w-full rounded-full border border-cocoa/25 bg-ivory py-1.5 pl-8 pr-3.5 text-xs text-espresso focus:border-espresso focus:outline-none"
                onChange={(e) => setInvoiceSearch(e.target.value)}
                placeholder="Cari nomor invoice, ID pesanan, nama..."
                type="search"
                value={invoiceSearch}
              />
            </div>
            <div
              aria-label="Filter status invoice"
              className="flex flex-wrap items-center gap-6 border-b border-cocoa/15"
              role="tablist"
            >
              {(
                [
                  { id: "semua", label: "Semua Invoice" },
                  { id: "belum dibayar", label: "Belum Dibayar" },
                  { id: "dp dibayar", label: "DP Dibayar" },
                  { id: "lunas", label: "Lunas" },
                ] as const
              ).map((tab) => {
                const isActive = invoiceFilter === tab.id;
                return (
                  <button
                    aria-selected={isActive}
                    className={`group relative -mb-px cursor-pointer pb-2.5 text-xs transition-colors duration-300 ${
                      isActive
                        ? "font-semibold text-[#493326]"
                        : "font-medium text-muted hover:text-espresso"
                    }`}
                    key={tab.id}
                    onClick={() => setInvoiceFilter(tab.id)}
                    role="tab"
                    type="button"
                  >
                    {tab.label}
                    <span
                      aria-hidden="true"
                      className={`absolute inset-x-0 bottom-0 h-[2px] origin-left bg-[#493326] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        isActive
                          ? "scale-x-100 opacity-100"
                          : "scale-x-0 opacity-0 group-hover:scale-x-100 group-hover:opacity-30"
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-cocoa/15 bg-ivory">
            <table className="w-full min-w-[44rem] text-left text-xs">
              <thead className="border-b border-cocoa/12 bg-cream/45 text-[0.6875rem] uppercase tracking-[0.12em] text-cocoa">
                <tr>
                  <th className="px-4 py-3">Nomor Invoice</th>
                  <th className="px-4 py-3">ID Pesanan</th>
                  <th className="px-4 py-3">Nama Pelanggan</th>
                  <th className="px-4 py-3">Total Tagihan</th>
                  <th className="px-4 py-3">Dibayar</th>
                  <th className="px-4 py-3">Sisa Tagihan</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cocoa/10">
                {filteredInvoices.length === 0 ? (
                  <tr>
                    <td className="px-4 py-6 text-center text-muted" colSpan={8}>
                      Belum ada invoice yang cocok.
                    </td>
                  </tr>
                ) : (
                  filteredInvoices.map((inv) => (
                    <tr className="hover:bg-cream/25" key={inv.invoiceNo}>
                      <td className="px-4 py-3 font-medium text-espresso">{inv.invoiceNo}</td>
                      <td className="px-4 py-3 text-muted">{inv.order.id}</td>
                      <td className="px-4 py-3 text-espresso">{inv.order.customer.fullName}</td>
                      <td className="px-4 py-3 font-medium">{formatRp(inv.total)}</td>
                      <td className="px-4 py-3">{formatRp(inv.paid)}</td>
                      <td className="px-4 py-3">{formatRp(inv.remaining)}</td>
                      <td className="px-4 py-3">
                        <span className="rounded-full border border-cocoa/20 bg-cream/60 px-2.5 py-0.5 text-[0.6875rem] font-medium">
                          {inv.statusLabel}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          className="cursor-pointer text-xs font-medium text-cocoa underline underline-offset-4 hover:text-espresso"
                          onClick={() => setSelectedInvoiceOrder(inv.order)}
                          type="button"
                        >
                          Lihat Invoice
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {selectedInvoiceOrder && (selectedInvoiceOrder.invoice.tailoringFee ?? 0) > 0 ? (
            <div className="rounded-2xl border border-cocoa/25 bg-[#fffdf9] p-6 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-cocoa/15 pb-4">
                <div>
                  <p className="font-[family-name:var(--font-display)] text-xl tracking-[0.12em] text-espresso">
                    CELMIRA
                  </p>
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-cocoa">
                    INVOICE
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    Nomor Invoice: {selectedInvoiceOrder.invoice.dpInvoiceNumber || `INV-${selectedInvoiceOrder.id}`}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-cocoa/25 px-3.5 py-1.5 text-xs font-medium text-espresso hover:bg-cream"
                    onClick={() => window.print()}
                    type="button"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Cetak / PDF
                  </button>
                  <button
                    className="cursor-pointer rounded-full border border-cocoa/25 px-3 py-1.5 text-xs text-muted hover:text-espresso"
                    onClick={() => setSelectedInvoiceOrder(null)}
                    type="button"
                  >
                    Tutup
                  </button>
                </div>
              </div>
              <div className="mt-4 grid gap-4 text-xs sm:grid-cols-2">
                <div>
                  <p className="font-semibold uppercase tracking-[0.12em] text-cocoa">
                    Informasi Pelanggan
                  </p>
                  <p className="mt-1 font-medium text-espresso">
                    {selectedInvoiceOrder.customer.fullName}
                  </p>
                  <p className="text-muted">{selectedInvoiceOrder.customer.whatsapp}</p>
                  {selectedInvoiceOrder.customer.email ? (
                    <p className="text-muted">{selectedInvoiceOrder.customer.email}</p>
                  ) : null}
                </div>
                <div>
                  <p className="font-semibold uppercase tracking-[0.12em] text-cocoa">
                    Detail Pesanan
                  </p>
                  <p className="mt-1 font-medium text-espresso">
                    {selectedInvoiceOrder.categoryId.toUpperCase()} ·{" "}
                    {selectedInvoiceOrder.specifications.fabric}
                  </p>
                  <p className="text-muted">
                    Harga Busana: {formatRp(selectedInvoiceOrder.invoice.tailoringFee ?? 0)}
                  </p>
                  <p className="text-muted">
                    Ongkos Kirim: {formatRp(selectedInvoiceOrder.invoice.shippingFee ?? 0)}
                  </p>
                </div>
              </div>
              <div className="mt-4 border-t border-cocoa/15 pt-4 text-xs">
                <p className="font-semibold uppercase tracking-[0.12em] text-cocoa">
                  Ringkasan Pembayaran
                </p>
                <div className="mt-2 flex justify-between">
                  <span>Total Tagihan</span>
                  <strong>
                    {formatRp(
                      (selectedInvoiceOrder.invoice.tailoringFee ?? 0) +
                        (selectedInvoiceOrder.invoice.shippingFee ?? 0)
                    )}
                  </strong>
                </div>
                <div className="mt-1 flex justify-between text-muted">
                  <span>DP (50%)</span>
                  <span>{formatRp(selectedInvoiceOrder.invoice.dpAmount ?? 0)}</span>
                </div>
                <div className="mt-1 flex justify-between text-muted">
                  <span>Sisa Pelunasan</span>
                  <span>{formatRp(selectedInvoiceOrder.invoice.settlementTotalAmount ?? 0)}</span>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* 3. PEMBAYARAN */}
      {activeTab === "pembayaran" ? (
        <div className="overflow-x-auto rounded-2xl border border-cocoa/15 bg-ivory">
          <table className="w-full min-w-[46rem] text-left text-xs">
            <thead className="border-b border-cocoa/12 bg-cream/45 text-[0.6875rem] uppercase tracking-[0.12em] text-cocoa">
              <tr>
                <th className="px-4 py-3">ID Pembayaran</th>
                <th className="px-4 py-3">No. Invoice</th>
                <th className="px-4 py-3">Pelanggan</th>
                <th className="px-4 py-3">Jenis</th>
                <th className="px-4 py-3">Nominal</th>
                <th className="px-4 py-3">Metode</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Verifikasi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cocoa/10">
              {payments.map((pay) => (
                <tr className="hover:bg-cream/25" key={pay.id}>
                  <td className="px-4 py-3 font-medium text-espresso">{pay.id}</td>
                  <td className="px-4 py-3 text-muted">{pay.invoiceNo}</td>
                  <td className="px-4 py-3 text-espresso">{pay.customerName}</td>
                  <td className="px-4 py-3">{pay.type}</td>
                  <td className="px-4 py-3 font-medium">{formatRp(pay.amount)}</td>
                  <td className="px-4 py-3">{pay.method}</td>
                  <td className="px-4 py-3">
                    <span className="rounded-full border border-cocoa/20 bg-cream/60 px-2.5 py-0.5 text-[0.6875rem]">
                      {pay.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-1.5">
                      <button
                        className="cursor-pointer rounded-full bg-espresso px-2.5 py-1 text-[0.6875rem] text-ivory hover:bg-cocoa"
                        onClick={() =>
                          setPaymentOverrides((prev) => ({
                            ...prev,
                            [pay.id]: { status: "Terverifikasi" },
                          }))
                        }
                        type="button"
                      >
                        Setujui
                      </button>
                      <button
                        className="cursor-pointer rounded-full border border-red-300 px-2.5 py-1 text-[0.6875rem] text-red-700 hover:bg-red-50"
                        onClick={() =>
                          setPaymentOverrides((prev) => ({
                            ...prev,
                            [pay.id]: { status: "Ditolak", note: "Bukti belum sesuai" },
                          }))
                        }
                        type="button"
                      >
                        Tolak
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {/* 4. PEMASUKAN */}
      {activeTab === "pemasukan" ? (
        <div className="flex flex-col gap-4">
          <div className="rounded-2xl border border-cocoa/15 bg-ivory p-4 text-xs">
            <span className="text-muted">Total Pemasukan Terverifikasi: </span>
            <strong className="text-sm text-espresso">{formatRp(totalIncome)}</strong>
          </div>
          <div className="overflow-x-auto rounded-2xl border border-cocoa/15 bg-ivory">
            <table className="w-full min-w-[38rem] text-left text-xs">
              <thead className="border-b border-cocoa/12 bg-cream/45 text-[0.6875rem] uppercase tracking-[0.12em] text-cocoa">
                <tr>
                  <th className="px-4 py-3">ID Transaksi</th>
                  <th className="px-4 py-3">Tanggal</th>
                  <th className="px-4 py-3">Sumber</th>
                  <th className="px-4 py-3">Referensi</th>
                  <th className="px-4 py-3">Pelanggan</th>
                  <th className="px-4 py-3">Metode</th>
                  <th className="px-4 py-3 text-right">Nominal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cocoa/10">
                {verifiedPayments.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3 font-medium">{p.id}</td>
                    <td className="px-4 py-3 text-muted">{p.date}</td>
                    <td className="px-4 py-3">Pembayaran {p.type}</td>
                    <td className="px-4 py-3 text-muted">{p.orderNumber}</td>
                    <td className="px-4 py-3">{p.customerName}</td>
                    <td className="px-4 py-3">{p.method}</td>
                    <td className="px-4 py-3 text-right font-medium">{formatRp(p.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {/* 5. PENGELUARAN */}
      {activeTab === "pengeluaran" ? (
        <div className="flex flex-col gap-5">
          <form
            className="grid gap-3 rounded-2xl border border-cocoa/15 bg-ivory p-5 sm:grid-cols-2 lg:grid-cols-3"
            onSubmit={handleAddExpense}
          >
            <input
              className="rounded-xl border border-cocoa/25 bg-cream/30 px-3 py-2 text-xs"
              onChange={(e) => setExpDate(e.target.value)}
              required
              type="date"
              value={expDate}
            />
            <input
              className="rounded-xl border border-cocoa/25 bg-cream/30 px-3 py-2 text-xs"
              onChange={(e) => setExpDesc(e.target.value)}
              placeholder="Deskripsi pengeluaran"
              required
              type="text"
              value={expDesc}
            />
            <select
              className="rounded-xl border border-cocoa/25 bg-cream/30 px-3 py-2 text-xs"
              onChange={(e) => setExpCat(e.target.value as ExpenseCategory)}
              value={expCat}
            >
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              className="rounded-xl border border-cocoa/25 bg-cream/30 px-3 py-2 text-xs"
              inputMode="numeric"
              onChange={(e) => setExpAmount(e.target.value)}
              placeholder="Nominal (Rp)"
              required
              type="text"
              value={expAmount}
            />
            <select
              className="rounded-xl border border-cocoa/25 bg-cream/30 px-3 py-2 text-xs"
              onChange={(e) => setExpMethod(e.target.value)}
              value={expMethod}
            >
              <option value="Transfer">Transfer</option>
              <option value="Tunai">Tunai</option>
            </select>
            <button
              className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full bg-espresso px-4 py-2 text-xs font-medium text-ivory hover:bg-cocoa"
              type="submit"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah Pengeluaran
            </button>
          </form>

          <div className="overflow-x-auto rounded-2xl border border-cocoa/15 bg-ivory">
            <table className="w-full min-w-[38rem] text-left text-xs">
              <thead className="border-b border-cocoa/12 bg-cream/45 text-[0.6875rem] uppercase tracking-[0.12em] text-cocoa">
                <tr>
                  <th className="px-4 py-3">ID</th>
                  <th className="px-4 py-3">Tanggal</th>
                  <th className="px-4 py-3">Deskripsi</th>
                  <th className="px-4 py-3">Kategori</th>
                  <th className="px-4 py-3">Nominal</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cocoa/10">
                {expenses.map((exp) => (
                  <tr key={exp.id}>
                    <td className="px-4 py-3 font-medium">{exp.id}</td>
                    <td className="px-4 py-3 text-muted">{exp.date}</td>
                    <td className="px-4 py-3">{exp.description}</td>
                    <td className="px-4 py-3">{exp.category}</td>
                    <td className="px-4 py-3 font-medium">{formatRp(exp.amount)}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        aria-label={`Hapus ${exp.description}`}
                        className="cursor-pointer text-red-600 hover:text-red-800"
                        onClick={() =>
                          setExpenses((prev) => prev.filter((item) => item.id !== exp.id))
                        }
                        type="button"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </div>
  );
}
