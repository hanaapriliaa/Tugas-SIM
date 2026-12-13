import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { describe, it } from "node:test";
import { createInitialOrderDraft } from "../lib/booking-options.ts";
import { listAdminCustomersInDb } from "../lib/server/admin-repo.ts";
import { upsertCustomerAccountByPhone, getCustomerAccountByPhone } from "../lib/server/customer-account.ts";
import {
  createOrderInDb,
  getOrderBySubmissionKeyInDb,
} from "../lib/server/order-repo.ts";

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

function makeDraft(name: string, whatsapp: string) {
  return {
    ...createInitialOrderDraft(),
    categoryId: "kebaya" as const,
    designSource: "celmira" as const,
    selectedCelmiraDesignId: "celmira-kebaya-brokat-panjang",
    customer: { fullName: name, whatsapp, email: "" },
    targetDate: "2026-12-20",
    agreedToTerms: true,
  };
}

describe("Pesanan akun pelanggan — idempotensi & visibilitas admin", () => {
  it("kunci pengajuan yang sama hanya menghasilkan satu pesanan", async () => {
    const { db, raw } = createSqliteD1();
    const account = await upsertCustomerAccountByPhone(db, {
      phoneNorm: "6281234567890",
      fullName: "Siti",
      whatsapp: "081234567890",
    });

    const first = await createOrderInDb(db, {
      draft: makeDraft("Siti", "081234567890"),
      customerSessionId: null,
      customerAccountId: account.id,
      submissionKey: "submission-key-1",
    });
    const replay = await createOrderInDb(db, {
      draft: makeDraft("Siti", "081234567890"),
      customerSessionId: null,
      customerAccountId: account.id,
      submissionKey: "submission-key-1",
    });

    assert.equal(replay.id, first.id, "pengajuan ulang harus mengembalikan pesanan yang sama");
    assert.equal(replay.orderCode, first.orderCode);

    const count = raw.prepare(`SELECT COUNT(*) AS total FROM orders`).get() as {
      total: number;
    };
    assert.equal(Number(count.total), 1, "tidak boleh ada pesanan ganda");

    const found = await getOrderBySubmissionKeyInDb(db, "submission-key-1", account.id);
    assert.equal(found?.order.id, first.id);
    assert.equal(found?.customerAccountId, account.id);
  });

  it("indeks unik kunci pengajuan dicakupkan per akun, bukan global", async () => {
    const { db, raw } = createSqliteD1();
    const account = await upsertCustomerAccountByPhone(db, {
      phoneNorm: "6281234567890",
      fullName: "Siti",
      whatsapp: "081234567890",
    });
    await createOrderInDb(db, {
      draft: makeDraft("Siti", "081234567890"),
      customerSessionId: null,
      customerAccountId: account.id,
      submissionKey: "schema-key-0001",
    });

    const indexes = raw
      .prepare(
        `SELECT name, sql FROM sqlite_master WHERE type = 'index' AND name LIKE 'idx_orders%'`
      )
      .all() as Array<{ name: string; sql: string | null }>;
    const names = indexes.map((row) => row.name);
    assert.ok(names.includes("idx_orders_account_submission_key"));
    assert.ok(!names.includes("idx_orders_submission_key"), "indeks global lama harus hilang");

    const scoped = indexes.find((row) => row.name === "idx_orders_account_submission_key");
    assert.match(String(scoped?.sql), /customer_account_id/);
    assert.match(String(scoped?.sql), /submission_key/);
  });

  it("dua pengajuan hampir bersamaan dengan kunci yang sama hanya membuat satu pesanan", async () => {
    const { db, raw } = createSqliteD1();
    const account = await upsertCustomerAccountByPhone(db, {
      phoneNorm: "6281234567890",
      fullName: "Siti",
      whatsapp: "081234567890",
    });

    const [first, second] = await Promise.all([
      createOrderInDb(db, {
        draft: makeDraft("Siti", "081234567890"),
        customerSessionId: null,
        customerAccountId: account.id,
        submissionKey: "race-key-0001",
      }),
      createOrderInDb(db, {
        draft: makeDraft("Siti", "081234567890"),
        customerSessionId: null,
        customerAccountId: account.id,
        submissionKey: "race-key-0001",
      }),
    ]);

    assert.equal(first.id, second.id, "kedua permintaan harus menerima pesanan yang sama");
    assert.equal(first.orderCode, second.orderCode);
    const count = raw.prepare(`SELECT COUNT(*) AS total FROM orders`).get() as {
      total: number;
    };
    assert.equal(Number(count.total), 1, "balapan tidak boleh membuat pesanan kedua");
  });

  it("kunci yang sama pada akun berbeda tidak mengembalikan pesanan akun lain", async () => {
    const { db, raw } = createSqliteD1();
    const accountA = await upsertCustomerAccountByPhone(db, {
      phoneNorm: "628111222333",
      fullName: "Akun A",
      whatsapp: "08111222333",
    });
    const accountB = await upsertCustomerAccountByPhone(db, {
      phoneNorm: "628444555666",
      fullName: "Akun B",
      whatsapp: "08444555666",
    });

    const orderA = await createOrderInDb(db, {
      draft: makeDraft("Akun A", "08111222333"),
      customerSessionId: null,
      customerAccountId: accountA.id,
      submissionKey: "shared-key-0001",
    });
    const orderB = await createOrderInDb(db, {
      draft: makeDraft("Akun B", "08444555666"),
      customerSessionId: null,
      customerAccountId: accountB.id,
      submissionKey: "shared-key-0001",
    });

    assert.notEqual(orderB.id, orderA.id, "akun lain tidak boleh menerima pesanan akun pertama");
    assert.notEqual(orderB.orderCode, orderA.orderCode);

    const foundA = await getOrderBySubmissionKeyInDb(db, "shared-key-0001", accountA.id);
    const foundB = await getOrderBySubmissionKeyInDb(db, "shared-key-0001", accountB.id);
    assert.equal(foundA?.order.id, orderA.id);
    assert.equal(foundB?.order.id, orderB.id);

    const unknownAccount = await getOrderBySubmissionKeyInDb(
      db,
      "shared-key-0001",
      "acct-tidak-dikenal"
    );
    assert.equal(unknownAccount, null, "kunci akun lain tidak boleh bocor");

    const count = raw.prepare(`SELECT COUNT(*) AS total FROM orders`).get() as {
      total: number;
    };
    assert.equal(Number(count.total), 2);
  });

  it("pengajuan tanpa kunci idempotensi tetap membuat pesanan baru", async () => {
    const { db, raw } = createSqliteD1();
    const account = await upsertCustomerAccountByPhone(db, {
      phoneNorm: "628777888999",
      fullName: "Tanpa Kunci",
      whatsapp: "08777888999",
    });

    const first = await createOrderInDb(db, {
      draft: makeDraft("Tanpa Kunci", "08777888999"),
      customerSessionId: null,
      customerAccountId: account.id,
    });
    const second = await createOrderInDb(db, {
      draft: makeDraft("Tanpa Kunci", "08777888999"),
      customerSessionId: null,
      customerAccountId: account.id,
    });

    assert.notEqual(first.id, second.id);
    const count = raw.prepare(`SELECT COUNT(*) AS total FROM orders`).get() as {
      total: number;
    };
    assert.equal(Number(count.total), 2, "tanpa kunci, dua pengajuan adalah dua pesanan");
  });

  it("kunci berbeda tetap membuat pesanan baru pada akun yang sama", async () => {
    const { db, raw } = createSqliteD1();
    const account = await upsertCustomerAccountByPhone(db, {
      phoneNorm: "6281234567890",
      fullName: "Siti",
      whatsapp: "081234567890",
    });

    const first = await createOrderInDb(db, {
      draft: makeDraft("Siti", "081234567890"),
      customerSessionId: null,
      customerAccountId: account.id,
      submissionKey: "key-a",
    });
    const second = await createOrderInDb(db, {
      draft: makeDraft("Siti", "081234567890"),
      customerSessionId: null,
      customerAccountId: account.id,
      submissionKey: "key-b",
    });

    assert.notEqual(second.id, first.id);
    assert.notEqual(second.orderCode, first.orderCode);
    const count = raw.prepare(`SELECT COUNT(*) AS total FROM orders`).get() as {
      total: number;
    };
    assert.equal(Number(count.total), 2);

    const customers = await listAdminCustomersInDb(db);
    const entry = customers.find((c) => c.customerKey === `acct:${account.id}`);
    assert.ok(entry);
    assert.equal(entry.totalOrders, 2, "riwayat pesanan akun yang sama harus terkonsolidasi");
  });

  it("pesanan lama dengan nomor sama digabung ke akun tanpa duplikasi", async () => {
    const { db } = createSqliteD1();
    const account = await upsertCustomerAccountByPhone(db, {
      phoneNorm: "6281234567890",
      fullName: "Siti",
      whatsapp: "081234567890",
    });

    // Pesanan lama sebelum akun OTP ada: tidak punya customer_account_id.
    await createOrderInDb(db, {
      draft: makeDraft("Siti", "081234567890"),
      customerSessionId: "sess-lama-001",
      customerAccountId: null,
    });

    const customers = await listAdminCustomersInDb(db);
    const entry = customers.find((c) => c.customerKey === `acct:${account.id}`);
    assert.ok(entry, "akun harus menjadi kunci pelanggan utama");
    assert.equal(entry.totalOrders, 1, "pesanan lama harus ikut terhitung di akun");

    const normalize = (value: string) => value.replace(/\D/g, "").replace(/^0/, "62");
    const samePhone = customers.filter(
      (c) => normalize(c.whatsapp) === normalize(account.phoneNorm)
    );
    assert.equal(samePhone.length, 1, "satu nomor hanya boleh tampil satu kali");
  });

  it("akun baru tanpa pesanan tetap tercatat di daftar pelanggan admin", async () => {
    const { db } = createSqliteD1();
    const account = await upsertCustomerAccountByPhone(db, {
      phoneNorm: "628999888777",
      fullName: "Rina",
      whatsapp: "08999888777",
    });

    const customers = await listAdminCustomersInDb(db);
    const entry = customers.find((c) => c.customerKey === `acct:${account.id}`);
    assert.ok(entry, "akun tanpa pesanan harus tetap muncul");
    assert.equal(entry.totalOrders, 0);
    assert.equal(entry.fullName, "Rina");
    assert.equal(entry.whatsapp, "628999888777");
  });

  it("profil dan alamat pengiriman tersimpan pada akun untuk pesanan berikutnya", async () => {
    const { db } = createSqliteD1();
    await upsertCustomerAccountByPhone(db, {
      phoneNorm: "6281234567890",
      fullName: "Siti",
      whatsapp: "081234567890",
      email: "siti@example.com",
      delivery: {
        method: "shipping",
        recipientName: "Siti",
        recipientPhone: "081234567890",
        addressLine: "Jl. Melati No. 5",
        city: "Sleman",
        province: "DI Yogyakarta",
        postalCode: "55281",
        country: "Indonesia",
        courierNote: "",
      },
    });

    const saved = await getCustomerAccountByPhone(db, "6281234567890");
    assert.ok(saved);
    assert.equal(saved.fullName, "Siti");
    assert.equal(saved.email, "siti@example.com");
    assert.equal(saved.delivery?.method, "shipping");
    assert.equal(saved.delivery?.addressLine, "Jl. Melati No. 5");

    // Pesanan berikutnya memperbarui profil, tetap pada akun yang sama.
    await upsertCustomerAccountByPhone(db, {
      phoneNorm: "6281234567890",
      fullName: "Siti Aminah",
      whatsapp: "081234567890",
      delivery: {
        method: "shipping",
        addressLine: "Jl. Baru No. 9",
        city: "Bantul",
        postalCode: "55711",
        courierNote: "",
      },
    });

    const updated = await getCustomerAccountByPhone(db, "6281234567890");
    assert.equal(updated?.fullName, "Siti Aminah");
    assert.equal(updated?.delivery?.addressLine, "Jl. Baru No. 9");
    assert.equal(updated?.delivery?.city, "Bantul");
  });
});
