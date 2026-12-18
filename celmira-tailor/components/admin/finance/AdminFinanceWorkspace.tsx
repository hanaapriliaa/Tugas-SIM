"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Download,
  FileText,
  Pencil,
  Plus,
  Printer,
  Receipt,
  Search,
  Trash2,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { CashFlowSankey } from "@/components/admin/finance/CashFlowSankey";
import { FinancialPieChart } from "@/components/admin/finance/FinancialPieChart";
import { StatusMessage } from "@/components/ui/StatusMessage";
import {
  SIMULATED_ADMIN_EXPENSES,
  SIMULATED_ADMIN_ORDERS,
} from "@/lib/admin-order-simulation";
import {
  createAdminExpenseApi,
  deleteAdminExpenseApi,
  fetchAdminExpensesApi,
  updateAdminExpenseApi,
} from "@/lib/finance-client";
import {
  EXPENSE_CATEGORIES,
  EXPENSE_PAYMENT_METHODS,
  computeAdminFinanceSummary,
  formatRpSigned,
  type ExpenseCategory,
  type ExpenseItem,
  type ExpensePaymentMethod,
  type FinancePaymentRecord,
  type FinancePeriodFilter,
} from "@/lib/finance-summary";
import { fetchAdminOrdersApi, runAdminOrderActionApi } from "@/lib/orders-client";
import type { PaymentStage, SubmittedOrder } from "@/lib/types/tailor";

type FinanceTab =
  | "overview"
  | "invoice"
  | "pembayaran"
  | "pemasukan"
  | "pengeluaran";

function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function monthStartIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}-01`;
}

function monthEndIsoDate(): string {
  const now = new Date();
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  const y = end.getFullYear();
  const m = String(end.getMonth() + 1).padStart(2, "0");
  const d = String(end.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function AdminFinanceWorkspace() {
  const [activeTab, setActiveTab] = useState<FinanceTab>("overview");
  const [period, setPeriod] = useState<FinancePeriodFilter>("bulan_ini");
  const [customStart, setCustomStart] = useState(monthStartIsoDate);
  const [customEnd, setCustomEnd] = useState(monthEndIsoDate);

  const [orders, setOrders] = useState<SubmittedOrder[]>([]);
  const [expenses, setExpenses] = useState<ExpenseItem[]>([]);
  const [isSimulated, setIsSimulated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [expenseFeedback, setExpenseFeedback] = useState<{
    tone: "success" | "error";
    message: string;
  } | null>(null);
  const [savingExpense, setSavingExpense] = useState(false);
  const [deletingExpenseId, setDeletingExpenseId] = useState<string | null>(null);

  const [invoiceSearch, setInvoiceSearch] = useState("");
  const [invoiceFilter, setInvoiceFilter] = useState<string>("semua");
  const [selectedInvoiceOrder, setSelectedInvoiceOrder] = useState<SubmittedOrder | null>(null);

  const [verifyingPaymentId, setVerifyingPaymentId] = useState<string | null>(null);
  const [paymentFeedback, setPaymentFeedback] = useState<{
    tone: "success" | "error";
    message: string;
  } | null>(null);

  // Form Pengeluaran (Tambah / Edit)
  const [editingExpenseId, setEditingExpenseId] = useState<string | null>(null);
  const [expDate, setExpDate] = useState(todayIsoDate);
  const [expDesc, setExpDesc] = useState("");
  const [expCat, setExpCat] = useState<ExpenseCategory>("Bahan Baku");
  const [expAmount, setExpAmount] = useState("");
  const [expMethod, setExpMethod] = useState<ExpensePaymentMethod>("Transfer");
  const [expNote, setExpNote] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const [ordersResult, expensesResult] = await Promise.allSettled([
        fetchAdminOrdersApi(),
        fetchAdminExpensesApi(),
      ]);

      if (!active) return;

      const ordersOk = ordersResult.status === "fulfilled";
      const expensesOk = expensesResult.status === "fulfilled";

      if (ordersOk || expensesOk) {
        // Mode aktual: gunakan data database D1 saja, JANGAN mencampurkan data dummy
        setOrders(ordersOk ? ordersResult.value.orders : []);
        setExpenses(expensesOk ? expensesResult.value.expenses : []);
        setIsSimulated(false);
      } else if (process.env.NODE_ENV === "development") {
        // Mode pratinjau lokal development ketika sesi admin belum login
        setOrders(SIMULATED_ADMIN_ORDERS);
        setExpenses(SIMULATED_ADMIN_EXPENSES);
        setIsSimulated(true);
      } else {
        setOrders([]);
        setExpenses([]);
        setIsSimulated(false);
      }

      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  // Satu sumber perhitungan terpusat untuk KPI, Sankey, Laporan Keuangan, dan 4 section
  const summary = useMemo(
    () =>
      computeAdminFinanceSummary({
        orders,
        expenses,
        period,
        customStart,
        customEnd,
        openingBalance: 0,
        isSimulated,
      }),
    [orders, expenses, period, customStart, customEnd, isSimulated]
  );

  async function handleVerifyPayment(pay: FinancePaymentRecord, decision: "approve" | "reject") {
    setPaymentFeedback(null);
    if (isSimulated) {
      setPaymentFeedback({
        tone: "error",
        message:
          "Mode pratinjau lokal tidak terhubung ke database. Masuk sebagai admin untuk memverifikasi pembayaran secara permanen.",
      });
      return;
    }

    const targetOrder = orders.find((o) => o.orderCode === pay.orderNumber);
    if (!targetOrder) {
      setPaymentFeedback({
        tone: "error",
        message: `Pesanan ${pay.orderNumber} tidak ditemukan.`,
      });
      return;
    }

    const stage: PaymentStage = pay.type === "DP" ? "dp" : "pelunasan";
    setVerifyingPaymentId(pay.id);
    try {
      const result = await runAdminOrderActionApi(targetOrder.id, {
        action: "verify_payment",
        stage,
        decision,
        adminNote: decision === "reject" ? "Bukti pembayaran belum sesuai" : undefined,
      });
      setOrders((prev) => prev.map((o) => (o.id === result.order.id ? result.order : o)));
      setPaymentFeedback({
        tone: "success",
        message:
          decision === "approve"
            ? `Pembayaran ${pay.type} untuk ${pay.orderNumber} berhasil diverifikasi dan tersimpan ke database.`
            : `Pembayaran ${pay.type} untuk ${pay.orderNumber} ditolak dan status tersimpan ke database.`,
      });
    } catch (error) {
      setPaymentFeedback({
        tone: "error",
        message:
          error instanceof Error
            ? error.message
            : "Gagal memperbarui status verifikasi pembayaran.",
      });
    } finally {
      setVerifyingPaymentId(null);
    }
  }

  const {
    periodBounds,
    invoices,
    cancelledInvoices,
    payments,
    verifiedPayments,
    filteredExpenses,
    openingBalance,
    totalIncome,
    totalExpense,
    netProfit,
    cashBalance,
    totalUnpaid,
    sankeyIncome,
    sankeyAllocations,
  } = summary;

  const filteredInvoices = useMemo(
    () =>
      [...invoices, ...cancelledInvoices].filter((inv) => {
        const matchesSearch =
          !invoiceSearch.trim() ||
          inv.invoiceNo.toLowerCase().includes(invoiceSearch.toLowerCase()) ||
          inv.order.id.toLowerCase().includes(invoiceSearch.toLowerCase()) ||
          inv.order.orderCode.toLowerCase().includes(invoiceSearch.toLowerCase()) ||
          inv.order.customer.fullName.toLowerCase().includes(invoiceSearch.toLowerCase());
        const matchesStatus =
          invoiceFilter === "semua" || inv.statusLabel.toLowerCase() === invoiceFilter;
        return matchesSearch && matchesStatus;
      }),
    [invoices, cancelledInvoices, invoiceSearch, invoiceFilter]
  );

  function resetExpenseForm() {
    setEditingExpenseId(null);
    setExpDate(todayIsoDate());
    setExpDesc("");
    setExpCat("Bahan Baku");
    setExpAmount("");
    setExpMethod("Transfer");
    setExpNote("");
  }

  function handleStartEditExpense(item: ExpenseItem) {
    setEditingExpenseId(item.id);
    setExpDate(item.date);
    setExpDesc(item.description);
    setExpCat(item.category);
    setExpAmount(String(item.amount));
    setExpMethod(item.method);
    setExpNote(item.note ?? "");
    setExpenseFeedback(null);
  }

  async function handleSubmitExpense(e: React.FormEvent) {
    e.preventDefault();
    setExpenseFeedback(null);

    const numeric = Number(expAmount.replace(/\D/g, ""));
    if (expDesc.trim().length < 2) {
      setExpenseFeedback({
        tone: "error",
        message: "Deskripsi pengeluaran minimal 2 karakter.",
      });
      return;
    }
    if (!Number.isInteger(numeric) || numeric <= 0) {
      setExpenseFeedback({
        tone: "error",
        message: "Nominal pengeluaran harus berupa angka lebih besar dari Rp 0.",
      });
      return;
    }

    const payload = {
      date: expDate,
      description: expDesc.trim(),
      category: expCat,
      amount: numeric,
      method: expMethod,
      note: expNote.trim(),
    };

    if (isSimulated) {
      if (editingExpenseId) {
        setExpenses((prev) =>
          prev.map((item) =>
            item.id === editingExpenseId
              ? { ...item, ...payload, updatedAt: new Date().toISOString() }
              : item
          )
        );
        setExpenseFeedback({
          tone: "success",
          message: "Catatan pengeluaran diperbarui pada mode pratinjau lokal.",
        });
      } else {
        const simId =
          typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
            ? crypto.randomUUID()
            : `sim-exp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const codeSuffix = Math.random().toString(36).slice(2, 6).toUpperCase();
        setExpenses((prev) => [
          {
            id: simId,
            expenseCode: `EXP-${payload.date.replace(/-/g, "").slice(0, 6)}-${codeSuffix}`,
            ...payload,
            deletedAt: null,
          },
          ...prev,
        ]);
        setExpenseFeedback({
          tone: "success",
          message: "Pengeluaran ditambahkan pada mode pratinjau lokal.",
        });
      }
      resetExpenseForm();
      return;
    }

    setSavingExpense(true);
    try {
      if (editingExpenseId) {
        const updated = await updateAdminExpenseApi(editingExpenseId, payload);
        setExpenses((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item))
        );
        setExpenseFeedback({
          tone: "success",
          message: `Pengeluaran "${updated.description}" berhasil diperbarui di database.`,
        });
      } else {
        const created = await createAdminExpenseApi(payload);
        setExpenses((prev) => [created, ...prev]);
        setExpenseFeedback({
          tone: "success",
          message: `Pengeluaran "${created.description}" berhasil disimpan ke database.`,
        });
      }
      resetExpenseForm();
    } catch (err) {
      setExpenseFeedback({
        tone: "error",
        message: err instanceof Error ? err.message : "Gagal menyimpan catatan pengeluaran.",
      });
    } finally {
      setSavingExpense(false);
    }
  }

  async function handleDeleteExpense(item: ExpenseItem) {
    setExpenseFeedback(null);

    if (isSimulated) {
      setExpenses((prev) => prev.filter((row) => row.id !== item.id));
      if (editingExpenseId === item.id) resetExpenseForm();
      setExpenseFeedback({
        tone: "success",
        message: `Pengeluaran "${item.description}" dihapus dari pratinjau lokal.`,
      });
      return;
    }

    setDeletingExpenseId(item.id);
    try {
      await deleteAdminExpenseApi(item.id);
      setExpenses((prev) => prev.filter((row) => row.id !== item.id));
      if (editingExpenseId === item.id) resetExpenseForm();
      setExpenseFeedback({
        tone: "success",
        message: `Pengeluaran "${item.description}" berhasil dihapus (soft delete; riwayat audit tetap tersimpan).`,
      });
    } catch (err) {
      setExpenseFeedback({
        tone: "error",
        message: err instanceof Error ? err.message : "Gagal menghapus pengeluaran.",
      });
    } finally {
      setDeletingExpenseId(null);
    }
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
      <div className="flex flex-col gap-3">
        <p className="text-sm text-muted">
          Kelola invoice, pembayaran, pemasukan, pengeluaran, dan laporan keuangan Celmira.
        </p>
        {isSimulated ? (
          <StatusMessage title="Menampilkan data simulasi (pratinjau lokal)" variant="warning">
            Sesi admin belum terhubung ke database sehingga angka keuangan yang tampil bukan data
            transaksi aktual dan perubahan sementara tidak tersimpan permanen. Masuk dengan akun
            admin untuk memuat dan mengelola data keuangan asli.
          </StatusMessage>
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
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: "hari_ini", label: "Hari ini" },
                  { id: "minggu_ini", label: "Minggu ini" },
                  { id: "bulan_ini", label: "Bulan ini" },
                  { id: "tahun_ini", label: "Tahun ini" },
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
            <span className="text-[0.6875rem] text-muted">
              Periode: {periodBounds.from} s.d. {periodBounds.to}
            </span>
          </div>

          <FinancialPieChart
            cashBalance={cashBalance}
            netProfit={netProfit}
            periodBounds={periodBounds}
            totalExpense={totalExpense}
            totalIncome={totalIncome}
            totalInvoices={invoices.length}
            totalUnpaid={totalUnpaid}
          />

          <CashFlowSankey
            allocations={sankeyAllocations}
            incomeSources={sankeyIncome}
            totalIncome={totalIncome}
          />

          {/* Laporan Keuangan (menyatu di Overview Keuangan — hanya data aktual D1, tanpa data simulasi) */}
          {(() => {
            const reportOpening = isSimulated ? 0 : openingBalance;
            const reportIncome = isSimulated ? 0 : totalIncome;
            const reportExpense = isSimulated ? 0 : totalExpense;
            const reportProfit = isSimulated ? 0 : netProfit;
            const reportCash = isSimulated ? 0 : cashBalance;
            const reportInvoiceCount = isSimulated ? 0 : invoices.length;
            const reportUnpaid = isSimulated ? 0 : totalUnpaid;
            const hasActualData =
              !isSimulated &&
              (reportOpening !== 0 ||
                reportIncome !== 0 ||
                reportExpense !== 0 ||
                reportInvoiceCount > 0 ||
                reportUnpaid !== 0);

            return (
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
                      Ringkasan arus kas dan keuntungan bersih berdasarkan transaksi aktual tercatat
                      ({periodBounds.from} s.d. {periodBounds.to}).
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

                {!hasActualData ? (
                  <p className="rounded-xl border border-cocoa/12 bg-cream/40 px-4 py-3 text-xs text-muted">
                    {isSimulated
                      ? "Laporan Keuangan hanya menampilkan data aktual dari database D1 (data simulasi tidak ditampilkan). Masuk dengan akun admin untuk memuat transaksi aktual."
                      : "Belum ada transaksi aktual yang tercatat pada periode ini."}
                  </p>
                ) : null}

                <dl className="divide-y divide-cocoa/10 text-xs sm:text-sm">
                  {reportOpening !== 0 ? (
                    <div className="flex justify-between py-2.5">
                      <dt className="text-muted">Saldo Awal Periode</dt>
                      <dd
                        className={`font-medium ${
                          reportOpening < 0 ? "text-[#8A3B32]" : "text-espresso"
                        }`}
                      >
                        {formatRpSigned(reportOpening)}
                      </dd>
                    </div>
                  ) : null}
                  <div className="flex justify-between py-2.5">
                    <dt className="text-muted">Total Pemasukan</dt>
                    <dd className="font-semibold text-espresso">{formatRpSigned(reportIncome)}</dd>
                  </div>
                  <div className="flex justify-between py-2.5">
                    <dt className="text-muted">Total Pengeluaran</dt>
                    <dd className="font-semibold text-espresso">{formatRpSigned(reportExpense)}</dd>
                  </div>
                  <div className="flex justify-between py-2.5">
                    <dt className="text-muted">Keuntungan Bersih</dt>
                    <dd
                      className={`font-semibold ${
                        reportProfit < 0 ? "text-[#8A3B32]" : "text-espresso"
                      }`}
                    >
                      {formatRpSigned(reportProfit)}
                    </dd>
                  </div>
                  <div className="flex justify-between py-2.5">
                    <dt className="text-muted">Saldo Kas</dt>
                    <dd
                      className={`font-semibold ${
                        reportCash < 0 ? "text-[#8A3B32]" : "text-espresso"
                      }`}
                    >
                      {formatRpSigned(reportCash)}
                    </dd>
                  </div>
                  <div className="flex justify-between py-2.5">
                    <dt className="text-muted">Jumlah Invoice</dt>
                    <dd className="font-medium text-espresso">{reportInvoiceCount}</dd>
                  </div>
                  <div className="flex justify-between py-2.5">
                    <dt className="text-muted">Tagihan Belum Lunas</dt>
                    <dd className="font-medium text-espresso">{formatRpSigned(reportUnpaid)}</dd>
                  </div>
                </dl>
              </section>
            );
          })()}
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
                  { id: "dibatalkan", label: "Dibatalkan" },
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
                      Belum ada invoice yang cocok pada periode ini.
                    </td>
                  </tr>
                ) : (
                  filteredInvoices.map((inv) => (
                    <tr className="hover:bg-cream/25" key={inv.invoiceNo}>
                      <td className="px-4 py-3 font-medium text-espresso">{inv.invoiceNo}</td>
                      <td className="px-4 py-3 text-muted">{inv.order.orderCode || inv.order.id}</td>
                      <td className="px-4 py-3 text-espresso">{inv.order.customer.fullName}</td>
                      <td className="px-4 py-3 font-medium">{formatRpSigned(inv.total)}</td>
                      <td className="px-4 py-3">{formatRpSigned(inv.paid)}</td>
                      <td className="px-4 py-3">{formatRpSigned(inv.remaining)}</td>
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

          {selectedInvoiceOrder &&
          ((selectedInvoiceOrder.invoice.tailoringFee ?? 0) > 0 ||
            Boolean(selectedInvoiceOrder.invoice.dpInvoiceNumber)) ? (() => {
            const fee = selectedInvoiceOrder.invoice.tailoringFee ?? 0;
            const ship = selectedInvoiceOrder.invoice.shippingFee ?? 0;
            const dpAmt = selectedInvoiceOrder.invoice.dpAmount ?? 0;
            const settlementAmt =
              selectedInvoiceOrder.invoice.settlementTotalAmount ??
              (fee > 0 ? Math.max(0, fee - dpAmt) + ship : 0);
            const dpPay = payments.find(
              (p) =>
                p.orderNumber === (selectedInvoiceOrder.orderCode || selectedInvoiceOrder.id) &&
                p.type === "DP"
            );
            const finPay = payments.find(
              (p) =>
                p.orderNumber === (selectedInvoiceOrder.orderCode || selectedInvoiceOrder.id) &&
                p.type === "Pelunasan"
            );
            return (
              <div className="rounded-2xl border border-cocoa/25 bg-[#fffdf9] p-6 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-cocoa/15 pb-4">
                  <div>
                    <p className="font-[family-name:var(--font-display)] text-xl tracking-[0.12em] text-espresso">
                      CELMIRA
                    </p>
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-cocoa">
                      INVOICE PESANAN · {selectedInvoiceOrder.orderCode || selectedInvoiceOrder.id}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      Invoice DP:{" "}
                      {selectedInvoiceOrder.invoice.dpInvoiceNumber ||
                        `INV-${selectedInvoiceOrder.orderCode || selectedInvoiceOrder.id}`}
                    </p>
                    {selectedInvoiceOrder.invoice.settlementInvoiceNumber ? (
                      <p className="text-xs text-muted">
                        Invoice Pelunasan: {selectedInvoiceOrder.invoice.settlementInvoiceNumber}
                      </p>
                    ) : null}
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
                      className="cursor-pointer rounded-full border border-cocoa/25 px-3.5 py-1.5 text-xs text-muted hover:text-espresso"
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
                    <p className="text-muted">Harga Busana: {formatRpSigned(fee)}</p>
                    <p className="text-muted">Ongkos Kirim: {formatRpSigned(ship)}</p>
                  </div>
                </div>
                <div className="mt-4 border-t border-cocoa/15 pt-4 text-xs">
                  <p className="font-semibold uppercase tracking-[0.12em] text-cocoa">
                    Ringkasan &amp; Riwayat Pembayaran
                  </p>
                  <div className="mt-2 flex justify-between">
                    <span>Total Tagihan</span>
                    <strong>{formatRpSigned(fee + ship)}</strong>
                  </div>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    <div className="rounded-xl border border-cocoa/12 bg-cream/35 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-espresso">DP (50%)</span>
                        <span className="rounded-full border border-cocoa/20 bg-ivory px-2 py-0.5 text-[0.65rem]">
                          {selectedInvoiceOrder.status === "dibatalkan"
                            ? "Dibatalkan"
                            : dpPay?.status ?? "Belum Dibayar"}
                        </span>
                      </div>
                      <p className="mt-1 font-semibold text-espresso">{formatRpSigned(dpAmt)}</p>
                      {dpPay ? (
                        <p className="mt-0.5 text-[0.6875rem] text-muted">
                          {dpPay.method} · {dpPay.date}
                        </p>
                      ) : null}
                    </div>
                    <div className="rounded-xl border border-cocoa/12 bg-cream/35 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-espresso">Pelunasan</span>
                        <span className="rounded-full border border-cocoa/20 bg-ivory px-2 py-0.5 text-[0.65rem]">
                          {selectedInvoiceOrder.status === "dibatalkan"
                            ? "Dibatalkan"
                            : finPay?.status ?? "Belum Dibayar"}
                        </span>
                      </div>
                      <p className="mt-1 font-semibold text-espresso">
                        {formatRpSigned(settlementAmt)}
                      </p>
                      {finPay ? (
                        <p className="mt-0.5 text-[0.6875rem] text-muted">
                          {finPay.method} · {finPay.date}
                        </p>
                      ) : null}
                    </div>
                  </div>
                </div>
              </div>
            );
          })() : null}
        </div>
      ) : null}

      {/* 3. PEMBAYARAN */}
      {activeTab === "pembayaran" ? (
        <div className="flex flex-col gap-4">
          {paymentFeedback ? (
            <StatusMessage
              variant={paymentFeedback.tone === "success" ? "success" : "error"}
            >
              {paymentFeedback.message}
            </StatusMessage>
          ) : null}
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
              {payments.length === 0 ? (
                <tr>
                  <td className="px-4 py-6 text-center text-muted" colSpan={8}>
                    Belum ada catatan pembayaran.
                  </td>
                </tr>
              ) : (
                payments.map((pay) => (
                  <tr className="hover:bg-cream/25" key={pay.id}>
                    <td className="px-4 py-3 font-medium text-espresso">{pay.id}</td>
                    <td className="px-4 py-3 text-muted">{pay.invoiceNo}</td>
                    <td className="px-4 py-3 text-espresso">{pay.customerName}</td>
                    <td className="px-4 py-3">{pay.type}</td>
                    <td className="px-4 py-3 font-medium">{formatRpSigned(pay.amount)}</td>
                    <td className="px-4 py-3">{pay.method}</td>
                    <td className="px-4 py-3">
                      <span className="rounded-full border border-cocoa/20 bg-cream/60 px-2.5 py-0.5 text-[0.6875rem]">
                        {pay.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-1.5">
                        <button
                          className="cursor-pointer rounded-full bg-espresso px-2.5 py-1 text-[0.6875rem] text-ivory hover:bg-cocoa disabled:cursor-not-allowed disabled:opacity-50"
                          disabled={
                            verifyingPaymentId === pay.id || pay.status === "Terverifikasi"
                          }
                          onClick={() => void handleVerifyPayment(pay, "approve")}
                          type="button"
                        >
                          {verifyingPaymentId === pay.id ? "Menyimpan..." : "Setujui"}
                        </button>
                        <button
                          className="cursor-pointer rounded-full border border-red-300 px-2.5 py-1 text-[0.6875rem] text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                          disabled={verifyingPaymentId === pay.id || pay.status === "Ditolak"}
                          onClick={() => void handleVerifyPayment(pay, "reject")}
                          type="button"
                        >
                          Tolak
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          </div>
        </div>
      ) : null}

      {/* 4. PEMASUKAN */}
      {activeTab === "pemasukan" ? (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-cocoa/15 bg-ivory p-4 text-xs">
            <div>
              <span className="text-muted">Total Pemasukan Terverifikasi: </span>
              <strong className="text-sm text-espresso">{formatRpSigned(totalIncome)}</strong>
            </div>
            <span className="text-muted">
              Periode {periodBounds.from} s.d. {periodBounds.to}
            </span>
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
                {verifiedPayments.length === 0 ? (
                  <tr>
                    <td className="px-4 py-6 text-center text-muted" colSpan={7}>
                      Belum ada pembayaran terverifikasi pada periode ini.
                    </td>
                  </tr>
                ) : (
                  verifiedPayments.map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-3 font-medium">{p.id}</td>
                      <td className="px-4 py-3 text-muted">{p.date}</td>
                      <td className="px-4 py-3">Pembayaran {p.type}</td>
                      <td className="px-4 py-3 text-muted">{p.orderNumber}</td>
                      <td className="px-4 py-3">{p.customerName}</td>
                      <td className="px-4 py-3">{p.method}</td>
                      <td className="px-4 py-3 text-right font-medium">
                        {formatRpSigned(p.amount)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {/* 5. PENGELUARAN (Sumber Tunggal Pengeluaran — Terintegrasi D1 CRUD & Soft Delete) */}
      {activeTab === "pengeluaran" ? (
        <div className="flex flex-col gap-5">
          <form
            className="flex flex-col gap-3 rounded-2xl border border-cocoa/15 bg-ivory p-5"
            onSubmit={handleSubmitExpense}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-cocoa">
                {editingExpenseId ? "Edit Catatan Pengeluaran" : "Tambah Pengeluaran Baru"}
              </p>
              {editingExpenseId ? (
                <button
                  className="cursor-pointer text-xs text-muted underline underline-offset-4 hover:text-espresso"
                  onClick={resetExpenseForm}
                  type="button"
                >
                  Batal Edit
                </button>
              ) : null}
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <input
                aria-label="Tanggal pengeluaran"
                className="rounded-xl border border-cocoa/25 bg-cream/30 px-3 py-2 text-xs text-espresso"
                onChange={(e) => setExpDate(e.target.value)}
                required
                type="date"
                value={expDate}
              />
              <input
                aria-label="Deskripsi pengeluaran"
                className="rounded-xl border border-cocoa/25 bg-cream/30 px-3 py-2 text-xs text-espresso"
                maxLength={160}
                onChange={(e) => setExpDesc(e.target.value)}
                placeholder="Deskripsi pengeluaran"
                required
                type="text"
                value={expDesc}
              />
              <select
                aria-label="Kategori pengeluaran"
                className="rounded-xl border border-cocoa/25 bg-cream/30 px-3 py-2 text-xs text-espresso"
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
                aria-label="Nominal pengeluaran"
                className="rounded-xl border border-cocoa/25 bg-cream/30 px-3 py-2 text-xs text-espresso"
                inputMode="numeric"
                onChange={(e) => setExpAmount(e.target.value)}
                placeholder="Nominal (Rp)"
                required
                type="text"
                value={expAmount}
              />
              <select
                aria-label="Metode pembayaran pengeluaran"
                className="rounded-xl border border-cocoa/25 bg-cream/30 px-3 py-2 text-xs text-espresso"
                onChange={(e) => setExpMethod(e.target.value as ExpensePaymentMethod)}
                value={expMethod}
              >
                {EXPENSE_PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
              <input
                aria-label="Catatan pengeluaran"
                className="rounded-xl border border-cocoa/25 bg-cream/30 px-3 py-2 text-xs text-espresso"
                maxLength={500}
                onChange={(e) => setExpNote(e.target.value)}
                placeholder="Catatan (opsional)"
                type="text"
                value={expNote}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <span className="text-[0.6875rem] text-muted">
                Total pengeluaran periode ({periodBounds.from} s.d. {periodBounds.to}):{" "}
                <strong className="text-espresso">{formatRpSigned(totalExpense)}</strong>
              </span>
              <button
                className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full bg-espresso px-4 py-2 text-xs font-medium text-ivory hover:bg-cocoa disabled:cursor-not-allowed disabled:opacity-60"
                disabled={savingExpense}
                type="submit"
              >
                <Plus className="h-3.5 w-3.5" />
                {savingExpense
                  ? "Menyimpan..."
                  : editingExpenseId
                    ? "Simpan Perubahan"
                    : "Tambah Pengeluaran"}
              </button>
            </div>
          </form>

          {expenseFeedback ? (
            <p
              className={`rounded-xl border px-4 py-2.5 text-xs ${
                expenseFeedback.tone === "error"
                  ? "border-red-300 bg-red-50/70 text-red-800"
                  : "border-cocoa/20 bg-cream/60 text-espresso"
              }`}
              role="status"
            >
              {expenseFeedback.message}
            </p>
          ) : null}

          <div className="overflow-x-auto rounded-2xl border border-cocoa/15 bg-ivory">
            <table className="w-full min-w-[42rem] text-left text-xs">
              <thead className="border-b border-cocoa/12 bg-cream/45 text-[0.6875rem] uppercase tracking-[0.12em] text-cocoa">
                <tr>
                  <th className="px-4 py-3">Kode</th>
                  <th className="px-4 py-3">Tanggal</th>
                  <th className="px-4 py-3">Deskripsi</th>
                  <th className="px-4 py-3">Kategori</th>
                  <th className="px-4 py-3">Metode</th>
                  <th className="px-4 py-3">Nominal</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cocoa/10">
                {loading ? (
                  <tr>
                    <td className="px-4 py-6 text-center text-muted" colSpan={7}>
                      Memuat data pengeluaran...
                    </td>
                  </tr>
                ) : filteredExpenses.length === 0 ? (
                  <tr>
                    <td className="px-4 py-6 text-center text-muted" colSpan={7}>
                      Belum ada pengeluaran tercatat pada periode {periodBounds.from} s.d.{" "}
                      {periodBounds.to}.
                    </td>
                  </tr>
                ) : (
                  filteredExpenses.map((exp) => (
                    <tr className="hover:bg-cream/25" key={exp.id}>
                      <td className="px-4 py-3 font-medium text-espresso">{exp.expenseCode}</td>
                      <td className="px-4 py-3 text-muted">{exp.date}</td>
                      <td className="px-4 py-3">
                        <span className="block text-espresso">{exp.description}</span>
                        {exp.note ? (
                          <span className="block text-[0.6875rem] text-muted">{exp.note}</span>
                        ) : null}
                      </td>
                      <td className="px-4 py-3">{exp.category}</td>
                      <td className="px-4 py-3 text-muted">{exp.method}</td>
                      <td className="px-4 py-3 font-medium">{formatRpSigned(exp.amount)}</td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            aria-label={`Edit ${exp.description}`}
                            className="cursor-pointer text-cocoa hover:text-espresso"
                            onClick={() => handleStartEditExpense(exp)}
                            type="button"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            aria-label={`Hapus ${exp.description}`}
                            className="cursor-pointer text-red-600 hover:text-red-800 disabled:opacity-40"
                            disabled={deletingExpenseId === exp.id}
                            onClick={() => handleDeleteExpense(exp)}
                            type="button"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </div>
  );
}
