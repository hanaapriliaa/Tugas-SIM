import {
  EXPENSE_CATEGORIES,
  EXPENSE_PAYMENT_METHODS,
  isValidIsoDateOnly,
  type ExpenseCategory,
  type ExpenseItem,
  type ExpensePaymentMethod,
} from "../finance-summary.ts";
import { ensureExpenseSchema } from "./expense-schema.ts";

export const MAX_EXPENSE_DESCRIPTION_LENGTH = 160;
export const MAX_EXPENSE_NOTE_LENGTH = 500;
export const MAX_EXPENSE_AMOUNT = 1_000_000_000;

type ExpenseRow = {
  id: string;
  expense_code: string;
  expense_date: string;
  description: string;
  category: string;
  amount: number;
  payment_method: string;
  note: string;
  proof_file_name: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

export type ExpenseWritePayload = {
  date?: unknown;
  description?: unknown;
  category?: unknown;
  amount?: unknown;
  method?: unknown;
  note?: unknown;
};

export type ValidatedExpenseInput = {
  date: string;
  description: string;
  category: ExpenseCategory;
  amount: number;
  method: ExpensePaymentMethod;
  note: string;
};

type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: string; status: number };

function mapExpenseRow(row: ExpenseRow): ExpenseItem {
  return {
    id: row.id,
    expenseCode: row.expense_code,
    date: row.expense_date,
    description: row.description,
    category: row.category as ExpenseCategory,
    amount: Number(row.amount),
    method: row.payment_method as ExpensePaymentMethod,
    note: row.note ?? "",
    proofName: row.proof_file_name ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
  };
}

export function generateExpenseCode(dateStr: string): string {
  const compact = dateStr.replace(/-/g, "").slice(0, 6) || "000000";
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase().padEnd(4, "X");
  return `EXP-${compact}-${rand}`;
}

export function validateExpenseCreatePayload(
  payload: ExpenseWritePayload
): ValidationResult<ValidatedExpenseInput> {
  const date = typeof payload.date === "string" ? payload.date.trim() : "";
  if (!isValidIsoDateOnly(date)) {
    return { ok: false, error: "Tanggal pengeluaran wajib berformat YYYY-MM-DD yang valid.", status: 400 };
  }

  const description = typeof payload.description === "string" ? payload.description.trim() : "";
  if (description.length < 2) {
    return { ok: false, error: "Deskripsi pengeluaran minimal 2 karakter.", status: 400 };
  }
  if (description.length > MAX_EXPENSE_DESCRIPTION_LENGTH) {
    return {
      ok: false,
      error: `Deskripsi pengeluaran maksimal ${MAX_EXPENSE_DESCRIPTION_LENGTH} karakter.`,
      status: 400,
    };
  }

  const category = typeof payload.category === "string" ? payload.category.trim() : "";
  if (!(EXPENSE_CATEGORIES as readonly string[]).includes(category)) {
    return { ok: false, error: "Kategori pengeluaran tidak valid.", status: 400 };
  }

  const numericAmount =
    typeof payload.amount === "number"
      ? payload.amount
      : typeof payload.amount === "string"
        ? Number(payload.amount.replace(/[^\d.-]/g, ""))
        : NaN;

  if (!Number.isFinite(numericAmount) || !Number.isInteger(numericAmount) || numericAmount <= 0) {
    return {
      ok: false,
      error: "Nominal pengeluaran harus berupa bilangan bulat lebih besar dari Rp 0.",
      status: 400,
    };
  }
  if (numericAmount > MAX_EXPENSE_AMOUNT) {
    return {
      ok: false,
      error: "Nominal pengeluaran melebihi batas maksimum yang diizinkan.",
      status: 400,
    };
  }

  const method = typeof payload.method === "string" ? payload.method.trim() : "Transfer";
  if (!(EXPENSE_PAYMENT_METHODS as readonly string[]).includes(method)) {
    return { ok: false, error: "Metode pembayaran tidak valid.", status: 400 };
  }

  const note = typeof payload.note === "string" ? payload.note.trim() : "";
  if (note.length > MAX_EXPENSE_NOTE_LENGTH) {
    return {
      ok: false,
      error: `Catatan pengeluaran maksimal ${MAX_EXPENSE_NOTE_LENGTH} karakter.`,
      status: 400,
    };
  }

  return {
    ok: true,
    value: {
      date,
      description,
      category: category as ExpenseCategory,
      amount: numericAmount,
      method: method as ExpensePaymentMethod,
      note,
    },
  };
}

export async function listActiveExpensesInDb(
  db: D1Database,
  filters?: { from?: string; to?: string; category?: string }
): Promise<ExpenseItem[]> {
  await ensureExpenseSchema(db);

  const clauses: string[] = ["deleted_at IS NULL"];
  const bindings: unknown[] = [];

  if (filters?.from && isValidIsoDateOnly(filters.from)) {
    clauses.push("expense_date >= ?");
    bindings.push(filters.from);
  }
  if (filters?.to && isValidIsoDateOnly(filters.to)) {
    clauses.push("expense_date <= ?");
    bindings.push(filters.to);
  }
  if (
    filters?.category &&
    (EXPENSE_CATEGORIES as readonly string[]).includes(filters.category)
  ) {
    clauses.push("category = ?");
    bindings.push(filters.category);
  }

  const sql = `SELECT id, expense_code, expense_date, description, category, amount, payment_method, note, proof_file_name, created_at, updated_at, deleted_at
    FROM admin_expenses
    WHERE ${clauses.join(" AND ")}
    ORDER BY expense_date DESC, created_at DESC`;

  const result = await db.prepare(sql).bind(...bindings).all<ExpenseRow>();
  return (result.results ?? []).map(mapExpenseRow);
}

export async function createExpenseInDb(
  db: D1Database,
  payload: ExpenseWritePayload,
  now: Date = new Date()
): Promise<{ ok: true; expense: ExpenseItem } | { ok: false; error: string; status: number }> {
  const validated = validateExpenseCreatePayload(payload);
  if (!validated.ok) return validated;

  await ensureExpenseSchema(db);

  const id =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `exp-${now.getTime()}-${Math.random().toString(36).slice(2, 8)}`;
  const expenseCode = generateExpenseCode(validated.value.date);
  const timestamp = now.toISOString();

  await db
    .prepare(
      `INSERT INTO admin_expenses (
        id, expense_code, expense_date, description, category, amount,
        payment_method, note, created_at, updated_at, deleted_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`
    )
    .bind(
      id,
      expenseCode,
      validated.value.date,
      validated.value.description,
      validated.value.category,
      validated.value.amount,
      validated.value.method,
      validated.value.note,
      timestamp,
      timestamp
    )
    .run();

  return {
    ok: true,
    expense: {
      id,
      expenseCode,
      date: validated.value.date,
      description: validated.value.description,
      category: validated.value.category,
      amount: validated.value.amount,
      method: validated.value.method,
      note: validated.value.note,
      createdAt: timestamp,
      updatedAt: timestamp,
      deletedAt: null,
    },
  };
}

export async function updateExpenseInDb(
  db: D1Database,
  expenseId: string,
  payload: ExpenseWritePayload,
  now: Date = new Date()
): Promise<{ ok: true; expense: ExpenseItem } | { ok: false; error: string; status: number }> {
  await ensureExpenseSchema(db);

  const existing = await db
    .prepare(
      `SELECT id, expense_code, expense_date, description, category, amount, payment_method, note, proof_file_name, created_at, updated_at, deleted_at
       FROM admin_expenses
       WHERE id = ? AND deleted_at IS NULL`
    )
    .bind(expenseId)
    .first<ExpenseRow>();

  if (!existing) {
    return { ok: false, error: "Catatan pengeluaran tidak ditemukan atau sudah dihapus.", status: 404 };
  }

  const merged: ExpenseWritePayload = {
    date: payload.date !== undefined ? payload.date : existing.expense_date,
    description: payload.description !== undefined ? payload.description : existing.description,
    category: payload.category !== undefined ? payload.category : existing.category,
    amount: payload.amount !== undefined ? payload.amount : existing.amount,
    method: payload.method !== undefined ? payload.method : existing.payment_method,
    note: payload.note !== undefined ? payload.note : existing.note,
  };

  const validated = validateExpenseCreatePayload(merged);
  if (!validated.ok) return validated;

  const timestamp = now.toISOString();
  await db
    .prepare(
      `UPDATE admin_expenses
       SET expense_date = ?, description = ?, category = ?, amount = ?,
           payment_method = ?, note = ?, updated_at = ?
       WHERE id = ? AND deleted_at IS NULL`
    )
    .bind(
      validated.value.date,
      validated.value.description,
      validated.value.category,
      validated.value.amount,
      validated.value.method,
      validated.value.note,
      timestamp,
      expenseId
    )
    .run();

  return {
    ok: true,
    expense: mapExpenseRow({
      ...existing,
      expense_date: validated.value.date,
      description: validated.value.description,
      category: validated.value.category,
      amount: validated.value.amount,
      payment_method: validated.value.method,
      note: validated.value.note,
      updated_at: timestamp,
    }),
  };
}

/**
 * Soft delete: menandai deleted_at tanpa menghapus baris fisik dari database
 * sehingga riwayat tetap tersimpan untuk kebutuhan audit.
 */
export async function softDeleteExpenseInDb(
  db: D1Database,
  expenseId: string,
  now: Date = new Date()
): Promise<{ ok: true; id: string; deletedAt: string } | { ok: false; error: string; status: number }> {
  await ensureExpenseSchema(db);

  const existing = await db
    .prepare(`SELECT id FROM admin_expenses WHERE id = ? AND deleted_at IS NULL`)
    .bind(expenseId)
    .first<{ id: string }>();

  if (!existing) {
    return { ok: false, error: "Catatan pengeluaran tidak ditemukan atau sudah dihapus.", status: 404 };
  }

  const deletedAt = now.toISOString();
  await db
    .prepare(
      `UPDATE admin_expenses
       SET deleted_at = ?, updated_at = ?
       WHERE id = ? AND deleted_at IS NULL`
    )
    .bind(deletedAt, deletedAt, expenseId)
    .run();

  return { ok: true, id: expenseId, deletedAt };
}
