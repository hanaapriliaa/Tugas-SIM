import type { ExpenseCategory, ExpenseItem, ExpensePaymentMethod } from "@/lib/finance-summary";

export type ExpenseMutationInput = {
  date: string;
  description: string;
  category: ExpenseCategory;
  amount: number;
  method: ExpensePaymentMethod;
  note: string;
};

async function parseJsonSafe<T>(response: Response): Promise<T | null> {
  try {
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

export async function fetchAdminExpensesApi(filters?: {
  from?: string;
  to?: string;
  category?: ExpenseCategory;
}): Promise<{ expenses: ExpenseItem[]; serverTime: string }> {
  const params = new URLSearchParams();
  if (filters?.from) params.set("from", filters.from);
  if (filters?.to) params.set("to", filters.to);
  if (filters?.category) params.set("category", filters.category);

  const query = params.toString();
  const response = await fetch(`/api/admin/expenses${query ? `?${query}` : ""}`, {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });

  const data = await parseJsonSafe<{ expenses?: ExpenseItem[]; serverTime?: string; error?: string }>(
    response
  );
  if (!response.ok) {
    throw new Error(data?.error || `Gagal memuat data pengeluaran (HTTP ${response.status}).`);
  }

  return {
    expenses: Array.isArray(data?.expenses) ? data.expenses : [],
    serverTime: data?.serverTime ?? new Date().toISOString(),
  };
}

export async function createAdminExpenseApi(
  input: ExpenseMutationInput
): Promise<ExpenseItem> {
  const response = await fetch("/api/admin/expenses", {
    method: "POST",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  });

  const data = await parseJsonSafe<{ expense?: ExpenseItem; error?: string }>(response);
  if (!response.ok || !data?.expense) {
    throw new Error(data?.error || `Gagal menyimpan pengeluaran (HTTP ${response.status}).`);
  }
  return data.expense;
}

export async function updateAdminExpenseApi(
  expenseId: string,
  input: Partial<ExpenseMutationInput>
): Promise<ExpenseItem> {
  const response = await fetch(`/api/admin/expenses/${encodeURIComponent(expenseId)}`, {
    method: "PATCH",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  });

  const data = await parseJsonSafe<{ expense?: ExpenseItem; error?: string }>(response);
  if (!response.ok || !data?.expense) {
    throw new Error(data?.error || `Gagal memperbarui pengeluaran (HTTP ${response.status}).`);
  }
  return data.expense;
}

export async function deleteAdminExpenseApi(expenseId: string): Promise<{ id: string }> {
  const response = await fetch(`/api/admin/expenses/${encodeURIComponent(expenseId)}`, {
    method: "DELETE",
    credentials: "include",
  });

  const data = await parseJsonSafe<{ ok?: boolean; id?: string; error?: string }>(response);
  if (!response.ok || !data?.ok) {
    throw new Error(data?.error || `Gagal menghapus pengeluaran (HTTP ${response.status}).`);
  }
  return { id: data.id ?? expenseId };
}
