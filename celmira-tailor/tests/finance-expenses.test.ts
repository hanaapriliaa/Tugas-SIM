import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { describe, it } from "node:test";
import { SIMULATED_ADMIN_EXPENSES } from "../lib/admin-order-simulation.ts";
import {
  computeAdminFinanceSummary,
  formatRpSigned,
  resolveFinancePeriodBounds,
  type ExpenseItem,
} from "../lib/finance-summary.ts";
import { normalizeSubmittedOrder } from "../lib/order-tracking.ts";
import { ensureAdminModuleSchema } from "../lib/server/admin-schema.ts";
import {
  createExpenseInDb,
  listActiveExpensesInDb,
  softDeleteExpenseInDb,
  updateExpenseInDb,
  validateExpenseCreatePayload,
} from "../lib/server/expense-repo.ts";
import type { SubmittedOrder } from "../lib/types/tailor.ts";

function createSqliteD1(): { db: D1Database; raw: DatabaseSync } {
  const raw = new DatabaseSync(":memory:");

  const makeStatement = (sql: string) => {
    let params: unknown[] = [];
    const stmtObj = {
      bind(...args: unknown[]) {
        params = args.map((v) => (v === undefined ? null : v));
        return stmtObj;
      },
      async first<T>(): Promise<T | null> {
        const prepared = raw.prepare(sql);
        const row = prepared.get(...(params as never[])) as T | undefined;
        return row ?? null;
      },
      async all<T>(): Promise<{ results: T[]; success: boolean }> {
        const prepared = raw.prepare(sql);
        const rows = prepared.all(...(params as never[])) as T[];
        return { results: rows, success: true };
      },
      async run(): Promise<{ success: boolean; meta: { changes: number } }> {
        const prepared = raw.prepare(sql);
        const info = prepared.run(...(params as never[]));
        return { success: true, meta: { changes: Number(info.changes ?? 0) } };
      },
    };
    return stmtObj;
  };

  const db = {
    prepare(sql: string) {
      return makeStatement(sql);
    },
    async batch(statements: Array<ReturnType<typeof makeStatement>>) {
      const results = [];
      for (const s of statements) {
        results.push(await s.run());
      }
      return results;
    },
  } as unknown as D1Database;

  return { db, raw };
}

function makeOrder(overrides: Partial<SubmittedOrder> = {}): SubmittedOrder {
  const base = normalizeSubmittedOrder({
    id: "ord-1",
    orderCode: "CM-TEST-001",
    trackingAccessCode: "TRK-TEST-001",
    createdAt: "2026-04-10T09:00:00.000Z",
    updatedAt: "2026-04-12T10:00:00.000Z",
    persistenceMode: "cloudflare-d1",
    status: "siap_diambil_atau_dikirim",
    productionStage: "siap_dikirim_atau_diambil",
    categoryId: "gamis",
    categoryName: "Gamis",
    designSource: "custom-upload",
    designTitle: "Gamis Payet Custom",
    customer: {
      fullName: "Nadia Kusuma",
      whatsapp: "081234567890",
      email: "nadia@example.com",
    },
    delivery: {
      method: "shipping",
      addressLine: "Jl. Braga No. 12",
      city: "Bandung",
      postalCode: "40111",
      settlementMethod: "Transfer",
      courierNote: "",
    },
    invoice: {
      quoteStatus: "disetujui",
      dpInvoiceNumber: "INV-DP-001",
      dpIssuedAt: "2026-04-10T09:00:00.000Z",
      tailoringFee: 1_000_000,
      dpAmount: 500_000,
      dpDueAt: "2026-04-11T09:00:00.000Z",
      shippingFee: 35_000,
      settlementTailoringAmount: 500_000,
      settlementTotalAmount: 535_000,
      settlementInvoiceNumber: "INV-FIN-001",
      settlementIssuedAt: "2026-04-12T10:00:00.000Z",
    },
    payments: [
      {
        id: "pay-dp-1",
        stage: "dp",
        invoiceNumber: "INV-DP-001",
        method: "qris",
        tailoringPortion: 500_000,
        shippingPortion: 0,
        totalAmount: 500_000,
        verificationStatus: "terverifikasi",
        verifiedAt: "2026-04-10T10:00:00.000Z",
      },
      {
        id: "pay-fin-1",
        stage: "pelunasan",
        invoiceNumber: "INV-FIN-001",
        method: "transfer",
        tailoringPortion: 500_000,
        shippingPortion: 35_000,
        totalAmount: 535_000,
        verificationStatus: "terverifikasi",
        verifiedAt: "2026-04-12T11:00:00.000Z",
      },
    ],
  } as unknown as SubmittedOrder);

  return {
    ...base,
    ...overrides,
    customer: { ...base.customer, ...(overrides.customer ?? {}) },
    invoice: { ...base.invoice, ...(overrides.invoice ?? {}) },
    delivery: { ...base.delivery, ...(overrides.delivery ?? {}) },
    payments: overrides.payments ?? base.payments,
  };
}

function makeExpense(overrides: Partial<ExpenseItem> = {}): ExpenseItem {
  return {
    id: "exp-1",
    expenseCode: "EXP-202604-ABCD",
    date: "2026-04-11",
    description: "Pembelian Kain Silk Premium",
    category: "Bahan Baku",
    amount: 400_000,
    method: "Transfer",
    note: "Supplier tekstil",
    deletedAt: null,
    ...overrides,
  };
}

describe("Finance Expenses — D1 Migration, Validation & Soft Delete Repo", () => {
  it("menjalankan file migrasi 0014_admin_expenses.sql dengan bersih dan menegakkan CHECK constraint", () => {
    const migrationPath = path.resolve(
      process.cwd(),
      "migrations",
      "0014_admin_expenses.sql"
    );
    const sql = readFileSync(migrationPath, "utf8");
    const raw = new DatabaseSync(":memory:");
    raw.exec(sql);

    const tables = raw
      .prepare(`SELECT name FROM sqlite_master WHERE type = 'table'`)
      .all() as Array<{ name: string }>;
    assert.ok(tables.some((t) => t.name === "admin_expenses"));

    const indexes = raw
      .prepare(`SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'admin_expenses'`)
      .all() as Array<{ name: string }>;
    const idxNames = new Set(indexes.map((i) => i.name));
    assert.ok(idxNames.has("idx_admin_expenses_active_date"));
    assert.ok(idxNames.has("idx_admin_expenses_category_date"));

    // CHECK constraint menolak amount <= 0
    assert.throws(() => {
      raw
        .prepare(
          `INSERT INTO admin_expenses (
            id, expense_code, expense_date, description, category, amount, payment_method, note, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          "bad-1",
          "EXP-202604-0001",
          "2026-04-10",
          "Test",
          "Bahan Baku",
          0,
          "Transfer",
          "",
          "2026-04-10T00:00:00.000Z",
          "2026-04-10T00:00:00.000Z"
        );
    });

    // CHECK constraint menolak kategori tidak dikenal
    assert.throws(() => {
      raw
        .prepare(
          `INSERT INTO admin_expenses (
            id, expense_code, expense_date, description, category, amount, payment_method, note, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          "bad-2",
          "EXP-202604-0002",
          "2026-04-10",
          "Test",
          "Kategori Palsu",
          10000,
          "Transfer",
          "",
          "2026-04-10T00:00:00.000Z",
          "2026-04-10T00:00:00.000Z"
        );
    });
  });

  it("ensureAdminModuleSchema menginisialisasi tabel admin_expenses tanpa memasukkan data dummy", async () => {
    const { db, raw } = createSqliteD1();
    await ensureAdminModuleSchema(db);

    const tables = raw
      .prepare(`SELECT name FROM sqlite_master WHERE type = 'table'`)
      .all() as Array<{ name: string }>;
    assert.ok(tables.some((t) => t.name === "admin_expenses"));

    // Database aktual harus dimulai dalam kondisi kosong, bukan berisi INITIAL_EXPENSES dummy
    const list = await listActiveExpensesInDb(db);
    assert.equal(list.length, 0);
    assert.equal(SIMULATED_ADMIN_EXPENSES.length, 3);
  });

  it("memvalidasi payload pengeluaran secara ketat (tanggal, deskripsi, kategori, nominal, metode)", () => {
    const valid = validateExpenseCreatePayload({
      date: "2026-04-15",
      description: "  Beli Benang Sutra  ",
      category: "Bahan Baku",
      amount: "175000",
      method: "QRIS",
      note: "  Toko Maju  ",
    });
    assert.equal(valid.ok, true);
    if (valid.ok) {
      assert.equal(valid.value.description, "Beli Benang Sutra");
      assert.equal(valid.value.amount, 175_000);
      assert.equal(valid.value.note, "Toko Maju");
    }

    assert.equal(
      validateExpenseCreatePayload({
        date: "2026-02-30",
        description: "Test",
        category: "Operasional",
        amount: 50000,
        method: "Tunai",
      }).ok,
      false
    );

    assert.equal(
      validateExpenseCreatePayload({
        date: "2026-04-15",
        description: "A",
        category: "Operasional",
        amount: 50000,
        method: "Tunai",
      }).ok,
      false
    );

    assert.equal(
      validateExpenseCreatePayload({
        date: "2026-04-15",
        description: "Nominal nol",
        category: "Operasional",
        amount: 0,
        method: "Tunai",
      }).ok,
      false
    );

    assert.equal(
      validateExpenseCreatePayload({
        date: "2026-04-15",
        description: "Nominal negatif",
        category: "Operasional",
        amount: -25000,
        method: "Tunai",
      }).ok,
      false
    );

    assert.equal(
      validateExpenseCreatePayload({
        date: "2026-04-15",
        description: "Nominal desimal",
        category: "Operasional",
        amount: 12500.5,
        method: "Tunai",
      }).ok,
      false
    );

    assert.equal(
      validateExpenseCreatePayload({
        date: "2026-04-15",
        description: "Metode salah",
        category: "Operasional",
        amount: 50000,
        method: "Crypto",
      }).ok,
      false
    );
  });

  it("mendukung CRUD penuh dan soft delete mempertahankan riwayat audit di database", async () => {
    const { db, raw } = createSqliteD1();

    const created = await createExpenseInDb(
      db,
      {
        date: "2026-04-11",
        description: "Kain Brokat Impor",
        category: "Bahan Baku",
        amount: 850_000,
        method: "Transfer",
        note: "Supplier A",
      },
      new Date("2026-04-11T08:00:00.000Z")
    );
    assert.equal(created.ok, true);
    if (!created.ok) return;

    assert.match(created.expense.expenseCode, /^EXP-202604-[A-Z0-9]{4}$/);
    assert.equal(created.expense.deletedAt, null);

    const listed1 = await listActiveExpensesInDb(db);
    assert.equal(listed1.length, 1);
    assert.equal(listed1[0].id, created.expense.id);

    // Update sebagian field
    const updated = await updateExpenseInDb(
      db,
      created.expense.id,
      { amount: 925_000, category: "Biaya Produksi", note: "Direvisi setelah diskon" },
      new Date("2026-04-11T09:30:00.000Z")
    );
    assert.equal(updated.ok, true);
    if (!updated.ok) return;
    assert.equal(updated.expense.amount, 925_000);
    assert.equal(updated.expense.category, "Biaya Produksi");
    assert.equal(updated.expense.description, "Kain Brokat Impor");

    // Soft delete
    const deleted = await softDeleteExpenseInDb(
      db,
      created.expense.id,
      new Date("2026-04-11T12:00:00.000Z")
    );
    assert.equal(deleted.ok, true);
    if (!deleted.ok) return;
    assert.equal(deleted.deletedAt, "2026-04-11T12:00:00.000Z");

    // Daftar aktif tidak menampilkan pengeluaran yang sudah dihapus
    const listedAfterDelete = await listActiveExpensesInDb(db);
    assert.equal(listedAfterDelete.length, 0);

    // Baris tetap tersimpan di tabel D1 dengan deleted_at terisi untuk jejak audit
    const auditRow = raw
      .prepare(`SELECT id, amount, deleted_at FROM admin_expenses WHERE id = ?`)
      .get(created.expense.id) as { id: string; amount: number; deleted_at: string | null } | undefined;
    assert.ok(auditRow);
    assert.equal(auditRow.amount, 925_000);
    assert.equal(auditRow.deleted_at, "2026-04-11T12:00:00.000Z");

    // Upaya edit atau hapus ulang pada data soft-deleted mengembalikan 404
    const retryUpdate = await updateExpenseInDb(db, created.expense.id, { amount: 100_000 });
    assert.equal(retryUpdate.ok, false);
    if (!retryUpdate.ok) assert.equal(retryUpdate.status, 404);

    const retryDelete = await softDeleteExpenseInDb(db, created.expense.id);
    assert.equal(retryDelete.ok, false);
    if (!retryDelete.ok) assert.equal(retryDelete.status, 404);
  });
});

describe("Unified Finance Summary — Overview Keuangan, Sankey & Laporan Keuangan", () => {
  const fixedNow = new Date(2026, 3, 15, 10, 0, 0); // 15 April 2026

  it("kasus transaksi kosong (mode aktual): seluruh total nol tanpa injeksi data dummy", () => {
    const summary = computeAdminFinanceSummary({
      orders: [],
      expenses: [],
      period: "bulan_ini",
      isSimulated: false,
      now: fixedNow,
    });

    assert.equal(summary.totalIncome, 0);
    assert.equal(summary.totalExpense, 0);
    assert.equal(summary.netProfit, 0);
    assert.equal(summary.cashBalance, 0);
    assert.equal(summary.openingBalance, 0);
    assert.equal(summary.totalUnpaid, 0);
    assert.equal(summary.invoices.length, 0);
    assert.equal(summary.verifiedPayments.length, 0);
    assert.equal(summary.filteredExpenses.length, 0);
    assert.ok(summary.sankeyIncome.every((item) => item.amount === 0));
    assert.ok(summary.sankeyAllocations.every((item) => item.amount === 0));
  });

  it("mengecualikan pesanan berstatus dibatalkan dari invoice, pembayaran, dan pemasukan", () => {
    const cancelledOrder = makeOrder({
      id: "ord-cancel",
      orderCode: "CM-CANCEL",
      status: "dibatalkan",
    });

    const summary = computeAdminFinanceSummary({
      orders: [cancelledOrder],
      expenses: [],
      period: "bulan_ini",
      now: fixedNow,
    });

    assert.equal(summary.invoices.length, 0);
    assert.equal(summary.payments.length, 0);
    assert.equal(summary.verifiedPayments.length, 0);
    assert.equal(summary.totalIncome, 0);
    assert.equal(summary.totalUnpaid, 0);
  });

  it("menghitung pemasukan berdasarkan status pembayaran terverifikasi, bukan hanya status pesanan selesai", () => {
    // Pesanan belum "selesai" (masih siap_diambil_atau_dikirim), namun DP & pelunasan sudah terverifikasi
    const activeVerifiedOrder = makeOrder({
      id: "ord-verified",
      status: "siap_diambil_atau_dikirim",
    });

    // Pesanan lain yang DP-nya masih menunggu verifikasi
    const pendingPaymentOrder = makeOrder({
      id: "ord-pending",
      orderCode: "CM-PENDING",
      status: "menunggu_verifikasi_dp",
      invoice: {
        quoteStatus: "disetujui",
        dpInvoiceNumber: "INV-DP-002",
        dpIssuedAt: "2026-04-12T08:00:00.000Z",
        tailoringFee: 800_000,
        dpAmount: 400_000,
        dpDueAt: "2026-04-13T08:00:00.000Z",
        shippingFee: 0,
        settlementTailoringAmount: 400_000,
        settlementTotalAmount: 400_000,
      },
      payments: [
        {
          id: "pay-dp-pending",
          stage: "dp",
          invoiceNumber: "INV-DP-002",
          method: "qris",
          tailoringPortion: 400_000,
          shippingPortion: 0,
          totalAmount: 400_000,
          verificationStatus: "menunggu_verifikasi_admin",
          proofUploadedAt: "2026-04-12T08:30:00.000Z",
        },
      ],
    });

    const summary = computeAdminFinanceSummary({
      orders: [activeVerifiedOrder, pendingPaymentOrder],
      expenses: [],
      period: "bulan_ini",
      now: fixedNow,
    });

    assert.equal(summary.dpIncome, 500_000);
    assert.equal(summary.settlementIncome, 535_000);
    assert.equal(summary.totalIncome, 1_035_000);
    assert.equal(summary.totalUnpaid, 800_000);
  });

  it("kasus defisit: Laba Bersih & Saldo Kas tampil negatif (TIDAK di-clamp ke Rp 0)", () => {
    const order = makeOrder(); // totalIncome = 1_035_000
    const expenses: ExpenseItem[] = [
      makeExpense({ id: "e1", category: "Bahan Baku", amount: 1_500_000 }),
      makeExpense({ id: "e2", category: "Biaya Produksi", amount: 950_000 }),
    ]; // totalExpense = 2_450_000

    const summary = computeAdminFinanceSummary({
      orders: [order],
      expenses,
      period: "bulan_ini",
      now: fixedNow,
    });

    assert.equal(summary.totalIncome, 1_035_000);
    assert.equal(summary.totalExpense, 2_450_000);
    assert.equal(summary.netProfit, -1_415_000);
    assert.equal(summary.cashBalance, -1_415_000);

    const kasAllocation = summary.sankeyAllocations.find((item) => item.id === "kas");
    assert.ok(kasAllocation);
    assert.equal(kasAllocation.amount, -1_415_000);
    assert.equal(formatRpSigned(summary.cashBalance), "-Rp 1.415.000");
  });

  it("memperhitungkan saldo awal sehingga Saldo Kas berbeda dari Laba Bersih periode berjalan", () => {
    // Transaksi bulan sebelumnya (Maret 2026) membentuk saldo awal periode April 2026
    const marchOrder = makeOrder({
      id: "ord-march",
      orderCode: "CM-MAR-001",
      createdAt: "2026-03-10T09:00:00.000Z",
      updatedAt: "2026-03-15T10:00:00.000Z",
      invoice: {
        quoteStatus: "disetujui",
        dpInvoiceNumber: "INV-MAR-001",
        dpIssuedAt: "2026-03-10T09:00:00.000Z",
        tailoringFee: 2_000_000,
        dpAmount: 1_000_000,
        dpDueAt: "2026-03-11T09:00:00.000Z",
        shippingFee: 0,
        settlementTailoringAmount: 1_000_000,
        settlementTotalAmount: 1_000_000,
        settlementIssuedAt: "2026-03-15T10:00:00.000Z",
      },
      payments: [
        {
          id: "pay-mar-dp",
          stage: "dp",
          invoiceNumber: "INV-MAR-001",
          method: "qris",
          tailoringPortion: 1_000_000,
          shippingPortion: 0,
          totalAmount: 1_000_000,
          verificationStatus: "terverifikasi",
          verifiedAt: "2026-03-10T10:00:00.000Z",
        },
        {
          id: "pay-mar-fin",
          stage: "pelunasan",
          invoiceNumber: "INV-MAR-001",
          method: "transfer",
          tailoringPortion: 1_000_000,
          shippingPortion: 0,
          totalAmount: 1_000_000,
          verificationStatus: "terverifikasi",
          verifiedAt: "2026-03-15T11:00:00.000Z",
        },
      ],
    });
    const marchExpense = makeExpense({
      id: "exp-march",
      date: "2026-03-20",
      category: "Operasional",
      amount: 500_000,
    });

    // Transaksi bulan April 2026 mengalami defisit periode -465.000
    const aprilOrder = makeOrder(); // 1_035_000
    const aprilExpense = makeExpense({
      id: "exp-april",
      date: "2026-04-14",
      category: "Bahan Baku",
      amount: 1_500_000,
    });

    const summary = computeAdminFinanceSummary({
      orders: [marchOrder, aprilOrder],
      expenses: [marchExpense, aprilExpense],
      period: "bulan_ini",
      openingBalance: 500_000, // saldo awal dasar sebelum Maret
      now: fixedNow,
    });

    // openingBalance periode April = 500_000 (dasar) + 2_000_000 (Maret in) - 500_000 (Maret out) = 2_000_000
    assert.equal(summary.openingBalance, 2_000_000);
    assert.equal(summary.totalIncome, 1_035_000);
    assert.equal(summary.totalExpense, 1_500_000);
    assert.equal(summary.netProfit, -465_000);
    // Saldo Kas = 2_000_000 + (-465_000) = 1_535_000 (berbeda dari Laba Bersih)
    assert.equal(summary.cashBalance, 1_535_000);
  });

  it("mengecualikan pengeluaran yang sudah soft-delete dan tidak menduplikasi ongkos kirim invoice", () => {
    const orderWithShipping = makeOrder(); // memiliki invoice.shippingFee = 35_000
    const expenses: ExpenseItem[] = [
      makeExpense({ id: "exp-active-1", category: "Bahan Baku", amount: 300_000 }),
      makeExpense({ id: "exp-active-2", category: "Peralatan", amount: 120_000 }),
      makeExpense({ id: "exp-active-3", category: "Lain-lain", amount: 80_000 }),
      makeExpense({
        id: "exp-deleted",
        category: "Operasional",
        amount: 999_000,
        deletedAt: "2026-04-12T15:00:00.000Z",
      }),
    ];

    const summary = computeAdminFinanceSummary({
      orders: [orderWithShipping],
      expenses,
      period: "bulan_ini",
      now: fixedNow,
    });

    // Pengeluaran soft-delete (999.000) dan invoice.shippingFee (35.000) TIDAK ikut dijumlahkan
    assert.equal(summary.totalExpense, 500_000);
    assert.equal(summary.expensesByCategory["Ongkos Kirim"], 0);
    assert.equal(summary.expensesByCategory.Operasional, 0);
    assert.equal(summary.filteredExpenses.length, 3);

    // Total 6 bucket alokasi pengeluaran pada Sankey sama persis dengan totalExpense (zero duplication)
    const sankeyExpenseSum = summary.sankeyAllocations
      .filter((item) => item.id !== "kas")
      .reduce((sum, item) => sum + item.amount, 0);
    assert.equal(sankeyExpenseSum, summary.totalExpense);

    // Peralatan (120.000) + Lain-lain (80.000) = 200.000 di bucket Pengeluaran Lainnya
    const otherBucket = summary.sankeyAllocations.find((item) => item.id === "lain-exp");
    assert.equal(otherBucket?.amount, 200_000);
  });

  it("filter periode custom menyaring tanggal secara akurat termasuk batas rentang terbalik", () => {
    const bounds = resolveFinancePeriodBounds("custom", "2026-04-20", "2026-04-10", fixedNow);
    assert.deepEqual(bounds, { from: "2026-04-10", to: "2026-04-20" });

    const inRange = makeExpense({ id: "e-in", date: "2026-04-15", amount: 250_000 });
    const outRangeFuture = makeExpense({ id: "e-future", date: "2026-04-25", amount: 900_000 });

    const summary = computeAdminFinanceSummary({
      orders: [],
      expenses: [inRange, outRangeFuture],
      period: "custom",
      customStart: "2026-04-10",
      customEnd: "2026-04-20",
      now: fixedNow,
    });

    assert.equal(summary.totalExpense, 250_000);
    assert.equal(summary.filteredExpenses.length, 1);
    assert.equal(summary.filteredExpenses[0].id, "e-in");
  });
});
