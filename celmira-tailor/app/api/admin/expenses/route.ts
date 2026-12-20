import { getAdminSession } from "@/lib/server/auth";
import { getChatEnv } from "@/lib/server/cf-env";
import {
  createExpenseInDb,
  listActiveExpensesInDb,
  type ExpenseWritePayload,
} from "@/lib/server/expense-repo";

export async function GET(request: Request) {
  const env = getChatEnv();
  const admin = await getAdminSession(request, env.DB);
  if (!admin) {
    return Response.json({ error: "Autentikasi admin diperlukan." }, { status: 401 });
  }

  const url = new URL(request.url);
  const from = url.searchParams.get("from") ?? undefined;
  const to = url.searchParams.get("to") ?? undefined;
  const category = url.searchParams.get("category") ?? undefined;

  const expenses = await listActiveExpensesInDb(env.DB, { from, to, category });
  return Response.json(
    { expenses, serverTime: new Date().toISOString() },
    { status: 200, headers: { "cache-control": "no-store" } }
  );
}

export async function POST(request: Request) {
  const env = getChatEnv();
  const admin = await getAdminSession(request, env.DB);
  if (!admin) {
    return Response.json({ error: "Autentikasi admin diperlukan." }, { status: 401 });
  }

  let body: ExpenseWritePayload;
  try {
    body = (await request.json()) as ExpenseWritePayload;
  } catch {
    return Response.json({ error: "Payload JSON tidak valid." }, { status: 400 });
  }

  const result = await createExpenseInDb(env.DB, body);
  if (!result.ok) {
    return Response.json({ error: result.error }, { status: result.status });
  }

  return Response.json(
    { expense: result.expense },
    { status: 201, headers: { "cache-control": "no-store" } }
  );
}
