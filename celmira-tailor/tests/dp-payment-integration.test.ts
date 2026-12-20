import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { describe, it } from "node:test";
import { createInitialOrderDraft } from "../lib/booking-options.ts";
import { computeAdminFinanceSummary } from "../lib/finance-summary.ts";
import { getOrderJourney } from "../lib/order-journey.ts";
import {
  adminSendQuote,
  adminVerifyPayment,
  canStartProduction,
  customerRespondToQuote,
  customerUploadPaymentProof,
  getLatestPaymentByStage,
  getPaymentSummaryBadge,
  isPaymentVerified,
} from "../lib/order-tracking.ts";
import { canAccessOrderTracking } from "../lib/tracking-access.ts";
import { upsertCustomerAccountByPhone } from "../lib/server/customer-account.ts";
import {
  createOrderInDb,
  getOrderByCode,
  getOrderById,
  listAllOrdersInDb,
  listOrdersByAccountInDb,
  saveOrderInDb,
} from "../lib/server/order-repo.ts";
import {
  MAX_FALLBACK_ORDER_FILE_BYTES,
  deleteOrderFile,
  getOrderFileWithOwner,
  readOrderFileContent,
  storeOrderFile,
} from "../lib/server/order-storage.ts";

const PNG_BYTES = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
  0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
]);

const FAKE_HTML_BYTES = new TextEncoder().encode("<html><script>alert(1)</script></html>");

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

function createMemoryR2(): { bucket: R2Bucket; objects: Map<string, Uint8Array> } {
  const objects = new Map<string, Uint8Array>();
  const bucket = {
    async put(key: string, value: Uint8Array | ArrayBuffer) {
      const bytes = value instanceof Uint8Array ? value : new Uint8Array(value);
      objects.set(key, new Uint8Array(bytes));
      return { key };
    },
    async get(key: string) {
      const bytes = objects.get(key);
      if (!bytes) return null;
      return {
        key,
        body: new ReadableStream({
          start(controller) {
            controller.enqueue(bytes);
            controller.close();
          },
        }),
      };
    },
    async delete(key: string) {
      objects.delete(key);
    },
  } as unknown as R2Bucket;
  return { bucket, objects };
}

function makeOrderDraft(name: string, whatsapp: string) {
  return {
    ...createInitialOrderDraft(),
    categoryId: "kebaya" as const,
    designSource: "celmira" as const,
    selectedCelmiraDesignId: "celmira-kebaya-brokat-panjang",
    customer: { fullName: name, whatsapp, email: "pelanggan@example.com" },
    delivery: {
      method: "pickup" as const,
      addressLine: "",
      city: "",
      postalCode: "",
      courierNote: "",
    },
    targetDate: "2026-12-30",
    agreedToTerms: true,
  };
}

describe("Integrasi End-to-End Pembayaran DP Pelanggan ↔ Admin (D1 + Storage)", () => {
  it("alur penuh: buat pesanan -> penawaran -> setujui -> unggah bukti DP (fallback tanpa R2) -> verifikasi admin -> sinkron D1, tracking, akun & finance", async () => {
    const { db, raw } = createSqliteD1();
    const t0 = new Date("2026-12-20T08:00:00.000Z");

    const account = await upsertCustomerAccountByPhone(db, {
      phoneNorm: "6281234567890",
      fullName: "Nadia Putri",
      whatsapp: "081234567890",
    });

    // 1. Pelanggan membuat pesanan
    const created = await createOrderInDb(db, {
      draft: makeOrderDraft("Nadia Putri", "081234567890"),
      customerSessionId: null,
      customerAccountId: account.id,
      now: t0,
    });
    assert.equal(created.status, "menunggu_penawaran");
    assert.equal(canStartProduction(created), false);

    // 2. Admin mengirim penawaran Rp 500.000
    const t1 = new Date("2026-12-20T08:15:00.000Z");
    const quotedRes = adminSendQuote(
      created,
      { tailoringFee: 500000, shippingFee: 0, estimatedCompletionDate: "2026-12-29" },
      t1
    );
    assert.equal(quotedRes.ok, true);
    if (!quotedRes.ok) return;
    const quoted = await saveOrderInDb(db, quotedRes.order);
    assert.equal(quoted.invoice.dpAmount, 250000);
    assert.equal(canStartProduction(quoted), false);

    // 3. Pelanggan menyetujui penawaran -> status menunggu_dp, belum boleh masuk produksi
    const t2 = new Date("2026-12-20T08:30:00.000Z");
    const approvedQuoteRes = customerRespondToQuote(quoted, { decision: "approve" }, t2, 24);
    assert.equal(approvedQuoteRes.ok, true);
    if (!approvedQuoteRes.ok) return;
    const awaitingDp = await saveOrderInDb(db, approvedQuoteRes.order);
    assert.equal(awaitingDp.status, "menunggu_dp");
    assert.equal(awaitingDp.invoice.dpAmount, 250000);
    assert.equal(isPaymentVerified(awaitingDp, "dp"), false);
    assert.equal(canStartProduction(awaitingDp), false);
    assert.equal(getPaymentSummaryBadge(awaitingDp, t2).label, "Menunggu Pembayaran DP (50%)");

    // 4. Pelanggan mengunggah bukti DP saat binding R2 tidak aktif (fallback BLOB privat D1)
    const t3 = new Date("2026-12-20T09:00:00.000Z");
    const storedProof = await storeOrderFile(db, undefined, {
      orderId: awaitingDp.id,
      kind: "payment_proof",
      fileName: "bukti-dp-qris.png",
      bytes: PNG_BYTES,
    });
    assert.equal(storedProof.ok, true);
    if (!storedProof.ok) return;
    assert.match(storedProof.file.url, /^\/api\/orders\/files\/ofile-/);

    const uploadedRes = customerUploadPaymentProof(
      awaitingDp,
      {
        stage: "dp",
        proofFileName: storedProof.file.fileName,
        proofMimeType: storedProof.file.mimeType,
        proofSize: storedProof.file.sizeBytes,
        proofPreviewDataUrl: storedProof.file.url,
        customerNote: "Transfer QRIS pukul 16.00 WIB",
      },
      t3
    );
    assert.equal(uploadedRes.ok, true);
    if (!uploadedRes.ok) return;
    const pendingVerify = await saveOrderInDb(db, uploadedRes.order);

    // Pastikan tidak ada Base64 di orders.payload_json
    const rawRow = raw
      .prepare(`SELECT payload_json FROM orders WHERE id = ?`)
      .get(pendingVerify.id) as { payload_json: string };
    assert.ok(!rawRow.payload_json.includes("data:image/"));

    // Pastikan konfirmasi pelanggan tidak langsung dianggap terverifikasi
    assert.equal(pendingVerify.status, "menunggu_verifikasi_dp");
    assert.equal(isPaymentVerified(pendingVerify, "dp"), false);
    assert.equal(canStartProduction(pendingVerify), false);

    // Pastikan akses file bukti bayar tetap privat (hanya pemilik akun / admin)
    const fileWithOwner = await getOrderFileWithOwner(db, storedProof.file.id);
    assert.ok(fileWithOwner);
    assert.equal(fileWithOwner.customerAccountId, account.id);
    assert.equal(
      canAccessOrderTracking({
        isAdmin: true,
        hasTrackingSession: false,
        customerSessionId: null,
        customerAccountId: null,
        orderCustomerSessionId: fileWithOwner.customerSessionId,
        orderCustomerAccountId: fileWithOwner.customerAccountId,
      }),
      true
    );
    assert.equal(
      canAccessOrderTracking({
        isAdmin: false,
        hasTrackingSession: false,
        customerSessionId: null,
        customerAccountId: account.id,
        orderCustomerSessionId: fileWithOwner.customerSessionId,
        orderCustomerAccountId: fileWithOwner.customerAccountId,
      }),
      true
    );
    assert.equal(
      canAccessOrderTracking({
        isAdmin: false,
        hasTrackingSession: false,
        customerSessionId: null,
        customerAccountId: "acct-other-user",
        orderCustomerSessionId: fileWithOwner.customerSessionId,
        orderCustomerAccountId: fileWithOwner.customerAccountId,
      }),
      false
    );

    const fileContent = await readOrderFileContent(db, undefined, fileWithOwner);
    assert.ok(fileContent);
    assert.equal(fileContent.source, "d1-fallback");
    assert.ok(fileContent.body instanceof Uint8Array);
    assert.deepEqual(fileContent.body, PNG_BYTES);

    // 5. Pelanggan mencoba mengirim konfirmasi dua kali saat masih menunggu verifikasi -> ditolak
    const duplicateUpload = customerUploadPaymentProof(
      pendingVerify,
      {
        stage: "dp",
        proofFileName: "bukti-duplikat.png",
        proofMimeType: "image/png",
        proofSize: PNG_BYTES.byteLength,
        proofPreviewDataUrl: storedProof.file.url,
      },
      new Date("2026-12-20T09:05:00.000Z")
    );
    assert.equal(duplicateUpload.ok, false);
    assert.equal(pendingVerify.payments.filter((p) => p.stage === "dp").length, 1);
    assert.equal(pendingVerify.payments[0].proofFileName, "bukti-dp-qris.png");

    // 6. Admin membaca pesanan dari D1 dan menyetujui pembayaran DP
    const adminLoaded = await getOrderById(db, pendingVerify.id);
    assert.ok(adminLoaded);
    assert.equal(adminLoaded.order.status, "menunggu_verifikasi_dp");

    const t4 = new Date("2026-12-20T09:30:00.000Z");
    const approveRes = adminVerifyPayment(
      adminLoaded.order,
      { stage: "dp", decision: "approve", adminNote: "Mutasi QRIS masuk Rp 250.000" },
      t4
    );
    assert.equal(approveRes.ok, true);
    if (!approveRes.ok) return;
    await saveOrderInDb(db, approveRes.order);

    // 7. Admin menekan tombol persetujuan berulang kali -> aman / ditolak tanpa catatan ganda
    const reloadedAdmin = await getOrderById(db, pendingVerify.id);
    assert.ok(reloadedAdmin);
    const doubleApprove = adminVerifyPayment(
      reloadedAdmin.order,
      { stage: "dp", decision: "approve" },
      new Date("2026-12-20T09:31:00.000Z")
    );
    assert.equal(doubleApprove.ok, false);

    // 8. Verifikasi sinkronisasi setelah refresh di sisi Admin, Tracking, Akun Pelanggan, & Finance
    const [trackView, accountOrders, allAdminOrders] = await Promise.all([
      getOrderByCode(db, created.orderCode),
      listOrdersByAccountInDb(db, { accountId: account.id, phoneNorm: "6281234567890" }),
      listAllOrdersInDb(db),
    ]);

    assert.ok(trackView);
    assert.equal(trackView.order.status, "dalam_produksi");
    assert.equal(isPaymentVerified(trackView.order, "dp"), true);
    assert.equal(canStartProduction(trackView.order), true);
    assert.equal(getPaymentSummaryBadge(trackView.order, t4).label, "DP 50% Terverifikasi");
    assert.equal(getOrderJourney(trackView.order).paymentChip, "DP Berhasil Dibayar");
    assert.equal(accountOrders.length, 1);
    assert.equal(accountOrders[0].status, "dalam_produksi");
    assert.equal(allAdminOrders.length, 1);
    assert.equal(allAdminOrders[0].status, "dalam_produksi");
    assert.equal(trackView.order.payments.filter((p) => p.stage === "dp").length, 1);
    assert.equal(trackView.order.payments[0].proofFileName, "bukti-dp-qris.png");

    // Sesi akun keluar lalu login ulang (upsert by phone) -> data tetap sama dari D1
    const reloginAccount = await upsertCustomerAccountByPhone(db, {
      phoneNorm: "6281234567890",
      now: new Date("2026-12-20T10:00:00.000Z"),
    });
    assert.equal(reloginAccount.id, account.id);
    const reloggedOrders = await listOrdersByAccountInDb(db, {
      accountId: reloginAccount.id,
      phoneNorm: "6281234567890",
    });
    assert.equal(reloggedOrders.length, 1);
    assert.equal(reloggedOrders[0].orderCode, created.orderCode);
    assert.equal(isPaymentVerified(reloggedOrders[0], "dp"), true);
    assert.equal(reloggedOrders[0].status, "dalam_produksi");

    // Verifikasi Invoice & Keuangan mencatat DP 50% secara akurat tanpa duplikasi
    const finance = computeAdminFinanceSummary({
      orders: allAdminOrders,
      expenses: [],
      period: "bulan_ini",
      now: t4,
    });
    assert.equal(finance.totalIncome, 250000);
    assert.equal(finance.totalUnpaid, 250000);
    assert.equal(finance.invoices.length, 1);
    assert.equal(finance.invoices[0].statusLabel, "DP Dibayar");
    assert.equal(finance.invoices[0].paid, 250000);
    assert.equal(finance.invoices[0].remaining, 250000);
    assert.equal(finance.payments.filter((p) => p.type === "DP" && p.status === "Terverifikasi").length, 1);
  });

  it("skenario penolakan DP -> unggah ulang -> persetujuan admin tetap konsisten tanpa duplikasi pemasukan", async () => {
    const { db } = createSqliteD1();
    const { bucket, objects } = createMemoryR2();
    const t0 = new Date("2026-12-20T08:00:00.000Z");

    const created = await createOrderInDb(db, {
      draft: makeOrderDraft("Siti Rahma", "081298765432"),
      customerSessionId: "sess-siti",
      customerAccountId: null,
      now: t0,
    });
    const quoted = adminSendQuote(created, { tailoringFee: 400000, shippingFee: 0 }, t0);
    assert.equal(quoted.ok, true);
    if (!quoted.ok) return;
    const approved = customerRespondToQuote(quoted.order, { decision: "approve" }, t0, 24);
    assert.equal(approved.ok, true);
    if (!approved.ok) return;
    let current = await saveOrderInDb(db, approved.order);

    // Unggah bukti 1 melalui R2 (prioritas R2 saat binding tersedia)
    const file1 = await storeOrderFile(db, bucket, {
      orderId: current.id,
      kind: "payment_proof",
      fileName: "bukti-salah.png",
      bytes: PNG_BYTES,
    });
    assert.equal(file1.ok, true);
    if (!file1.ok) return;
    assert.ok(!file1.file.r2Key.startsWith("d1-fallback/"));
    assert.equal(objects.has(file1.file.r2Key), true);
    const file1Record = await getOrderFileWithOwner(db, file1.file.id);
    assert.ok(file1Record);
    const file1Content = await readOrderFileContent(db, bucket, file1Record);
    assert.ok(file1Content);
    assert.equal(file1Content.source, "r2");
    const file1Bytes =
      file1Content.body instanceof Uint8Array
        ? file1Content.body
        : new Uint8Array(await new Response(file1Content.body).arrayBuffer());
    assert.deepEqual(file1Bytes, PNG_BYTES);

    const up1 = customerUploadPaymentProof(
      current,
      {
        stage: "dp",
        proofFileName: file1.file.fileName,
        proofMimeType: file1.file.mimeType,
        proofSize: file1.file.sizeBytes,
        proofPreviewDataUrl: file1.file.url,
      },
      new Date("2026-12-20T09:00:00.000Z")
    );
    assert.equal(up1.ok, true);
    if (!up1.ok) return;
    current = await saveOrderInDb(db, up1.order);

    // Penolakan tanpa alasan minimal 5 karakter harus ditolak
    const shortReject = adminVerifyPayment(
      current,
      { stage: "dp", decision: "reject", adminNote: "no" },
      new Date("2026-12-20T09:10:00.000Z")
    );
    assert.equal(shortReject.ok, false);

    // Admin menolak dengan alasan jelas
    const tReject = new Date("2026-12-20T09:15:00.000Z");
    const rejected = adminVerifyPayment(
      current,
      { stage: "dp", decision: "reject", adminNote: "Nominal transfer hanya Rp 100.000, kurang dari DP" },
      tReject
    );
    assert.equal(rejected.ok, true);
    if (!rejected.ok) return;
    current = await saveOrderInDb(db, rejected.order);

    const afterReject = await getOrderByCode(db, current.orderCode);
    assert.ok(afterReject);
    assert.equal(afterReject.order.status, "menunggu_dp");
    assert.equal(isPaymentVerified(afterReject.order, "dp"), false);
    assert.equal(canStartProduction(afterReject.order), false);
    assert.equal(getLatestPaymentByStage(afterReject.order, "dp")?.verificationStatus, "ditolak");
    assert.equal(
      getLatestPaymentByStage(afterReject.order, "dp")?.adminNote,
      "Nominal transfer hanya Rp 100.000, kurang dari DP"
    );
    assert.equal(
      getPaymentSummaryBadge(afterReject.order, tReject).label,
      "Bukti DP Ditolak — Unggah Ulang"
    );

    const financeAfterReject = computeAdminFinanceSummary({
      orders: [afterReject.order],
      expenses: [],
      period: "bulan_ini",
      now: tReject,
    });
    assert.equal(financeAfterReject.totalIncome, 0);
    assert.equal(financeAfterReject.invoices[0].statusLabel, "Belum Dibayar");
    assert.equal(financeAfterReject.payments[0].status, "Ditolak");

    // Pelanggan mengunggah ulang bukti DP yang valid
    const file2 = await storeOrderFile(db, bucket, {
      orderId: current.id,
      kind: "payment_proof",
      fileName: "bukti-dp-benar.png",
      bytes: PNG_BYTES,
    });
    assert.equal(file2.ok, true);
    if (!file2.ok) return;

    const up2 = customerUploadPaymentProof(
      afterReject.order,
      {
        stage: "dp",
        proofFileName: file2.file.fileName,
        proofMimeType: file2.file.mimeType,
        proofSize: file2.file.sizeBytes,
        proofPreviewDataUrl: file2.file.url,
        customerNote: "Transfer ulang Rp 200.000 lengkap",
      },
      new Date("2026-12-20T10:00:00.000Z")
    );
    assert.equal(up2.ok, true);
    if (!up2.ok) return;
    current = await saveOrderInDb(db, up2.order);
    assert.equal(current.status, "menunggu_verifikasi_dp");
    assert.equal(current.payments.filter((p) => p.stage === "dp").length, 2);

    // Admin menyetujui bukti unggah ulang
    const tApprove = new Date("2026-12-20T10:15:00.000Z");
    const approved2 = adminVerifyPayment(
      current,
      { stage: "dp", decision: "approve", adminNote: "Nominal Rp 200.000 sesuai" },
      tApprove
    );
    assert.equal(approved2.ok, true);
    if (!approved2.ok) return;
    current = await saveOrderInDb(db, approved2.order);

    const finalReloaded = await getOrderByCode(db, current.orderCode);
    assert.ok(finalReloaded);
    assert.equal(finalReloaded.order.status, "dalam_produksi");
    assert.equal(isPaymentVerified(finalReloaded.order, "dp"), true);
    assert.equal(getLatestPaymentByStage(finalReloaded.order, "dp")?.verificationStatus, "terverifikasi");
    assert.equal(canStartProduction(finalReloaded.order), true);

    const financeFinal = computeAdminFinanceSummary({
      orders: [finalReloaded.order],
      expenses: [],
      period: "bulan_ini",
      now: tApprove,
    });
    assert.equal(financeFinal.totalIncome, 200000);
    assert.equal(financeFinal.totalUnpaid, 200000);
    assert.equal(financeFinal.invoices[0].statusLabel, "DP Dibayar");
    assert.equal(financeFinal.payments.filter((p) => p.type === "DP").length, 1);
    assert.equal(financeFinal.payments[0].amount, 200000);
  });

  it("validasi keamanan penyimpanan: menolak file spoofed dan menolak file > 512 KB saat fallback tanpa R2, serta menghapus file bersih", async () => {
    const { db } = createSqliteD1();

    const spoofed = await storeOrderFile(db, undefined, {
      orderId: null,
      kind: "payment_proof",
      fileName: "bukti.jpg",
      bytes: FAKE_HTML_BYTES,
    });
    assert.equal(spoofed.ok, false);

    const tooLargeFallback = new Uint8Array(MAX_FALLBACK_ORDER_FILE_BYTES + 64);
    tooLargeFallback.set(PNG_BYTES, 0);
    const rejectedSize = await storeOrderFile(db, undefined, {
      orderId: null,
      kind: "payment_proof",
      fileName: "screenshot-besar.png",
      bytes: tooLargeFallback,
    });
    assert.equal(rejectedSize.ok, false);

    // File valid bisa dihapus bersih tanpa R2
    const valid = await storeOrderFile(db, undefined, {
      orderId: null,
      kind: "payment_proof",
      fileName: "bukti-valid.png",
      bytes: PNG_BYTES,
    });
    assert.equal(valid.ok, true);
    if (!valid.ok) return;
    await deleteOrderFile(db, undefined, valid.file.id);
    const afterDelete = await getOrderFileWithOwner(db, valid.file.id);
    assert.equal(afterDelete, null);
  });
});

describe("Sinkronisasi penawaran tahan balapan backfill legacy", () => {
  it("menonaktifkan baris legacy aktif lalu menyimpan bagian baru dan menerbitkan invoice DP tanpa gagal", async () => {
    const { db, raw } = createSqliteD1();
    const t0 = new Date("2026-12-20T11:00:00.000Z");
    const t1 = new Date("2026-12-20T11:05:00.000Z");

    const created = await createOrderInDb(db, {
      draft: makeOrderDraft("Rani Uji Balapan", "081298765432"),
      customerSessionId: null,
      customerAccountId: null,
      now: t0,
    });

    const quoteRes = adminSendQuote(
      created,
      { tailoringFee: 550000, shippingFee: 0, estimatedCompletionDate: "2026-12-30" },
      t1
    );
    assert.equal(quoteRes.ok, true);
    if (!quoteRes.ok) return;
    const quoted = quoteRes.order;

    // Simulasikan backfill runtime yang berjalan setelah UPDATE payload pesanan
    // tetapi sebelum sinkronisasi tabel bagian penawaran selesai.
    raw
      .prepare(
        `UPDATE orders SET status = ?, production_stage = ?, payload_json = ?, updated_at = ? WHERE id = ?`
      )
      .run(
        quoted.status,
        quoted.productionStage,
        JSON.stringify(quoted),
        quoted.updatedAt,
        created.id
      );
    for (const section of ["design", "schedule", "price"] as const) {
      raw
        .prepare(
          `INSERT INTO order_quote_sections
             (id, order_id, section, version, status, content_json, created_by, created_at, updated_at)
           VALUES (?, ?, ?, 1, 'menunggu_persetujuan', '{}', 'system', ?, ?)`
        )
        .run(`legacy-${section}-${created.id}`, created.id, section, t1.toISOString(), t1.toISOString());
    }

    // Tidak boleh melempar UNIQUE constraint dari indeks bagian aktif.
    await saveOrderInDb(db, quoted);

    const reloaded = await getOrderByCode(db, created.orderCode);
    assert.ok(reloaded);
    const sections = reloaded.order.quoteSections ?? [];
    const active = sections.filter((item) => item.status !== "digantikan");
    assert.equal(active.length, 3);
    assert.ok(active.every((item) => !item.id.startsWith("legacy-")));
    const legacyRows = sections.filter((item) => item.id.startsWith("legacy-"));
    assert.equal(legacyRows.length, 3);
    assert.ok(legacyRows.every((item) => item.status === "digantikan"));

    const approvedRes = customerRespondToQuote(
      reloaded.order,
      { decision: "approve" },
      new Date("2026-12-20T11:15:00.000Z")
    );
    assert.equal(approvedRes.ok, true);
    if (!approvedRes.ok) return;
    await saveOrderInDb(db, approvedRes.order);

    const afterApprove = await getOrderByCode(db, created.orderCode);
    assert.ok(afterApprove);
    assert.equal(afterApprove.order.status, "menunggu_dp");
    assert.equal(afterApprove.order.invoice.quoteStatus, "disetujui");
    assert.match(afterApprove.order.invoice.dpInvoiceNumber ?? "", /^INV-DP-/);
  });
});
