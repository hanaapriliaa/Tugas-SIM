import { getAdminSession } from "@/lib/server/auth";
import { getChatEnv } from "@/lib/server/cf-env";
import {
  softDeleteExpenseInDb,
  updateExpenseInDb,
  type ExpenseWritePayload,
} from "@/lib/server/expense-repo";

type RouteContext = {
  params: Promise<{ expenseId: string }>;
};

export async function PATCH(request: Request, context: RouteContext) {
  const env = getChatEnv();
  const admin = await getAdminSession(request, env.DB);
  if (!admin) {
    return Response.json({ error: "Autentikasi admin diperlukan." }, { status: 401 });
  }

  const { expenseId } = await context.params;
  let body: ExpenseWritePayload;
  try {
    body = (await request.json()) as ExpenseWritePayload;
  } catch {
    return Response.json({ error: "Payload JSON tidak valid." }, { status: 400 });
  }

  const result = await updateExpenseInDb(env.DB, expenseId, body);
  if (!result.ok) {
    return Response.json({ error: result.error }, { status: result.status });
  }

  return Response.json(
    { expense: result.expense },
    { status: 200, headers: { "cache-control": "no-store" } }
  );
}

export async function DELETE(request: Request, context: RouteContext) {
  const env = getChatEnv();
  const admin = await getAdminSession(request, env.DB);
  if (!admin) {
    return Response.json({ error: "Autentikasi admin diperlukan." }, { status: 401 });
  }

  const { expenseId } = await context.params;
  const result = await softDeleteExpenseInDb(env.DB, expenseId);
  if (!result.ok) {
    return Response.json({ error: result.error }, { status: result.status });
  }

  return Response.json(
    { ok: true, id: result.id, deletedAt: result.deletedAt },
    { status: 200, headers: { "cache-control": "no-store" } }
  );
}
