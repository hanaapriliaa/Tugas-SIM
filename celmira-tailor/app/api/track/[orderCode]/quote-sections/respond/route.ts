import { getOrderJourney } from "@/lib/order-journey";
import { customerRespondToQuoteSection } from "@/lib/order-tracking";
import { canAccessOrderTracking } from "@/lib/tracking-access";
import { getCustomerSession } from "@/lib/server/auth";
import { broadcastChatEvent, getChatEnv } from "@/lib/server/cf-env";
import { getCustomerAccountSession } from "@/lib/server/customer-account";
import {
  getOrderByCode,
  getOrInitPaymentConfigInDb,
  hasTrackingSessionAccess,
  saveOrderInDb,
} from "@/lib/server/order-repo";
import type { QuoteSectionKey } from "@/lib/types/tailor";

type RouteContext = {
  params: Promise<{ orderCode: string }>;
};

const VALID_SECTIONS: QuoteSectionKey[] = ["design", "schedule", "price"];

export async function POST(request: Request, context: RouteContext) {
  const env = getChatEnv();
  const { orderCode } = await context.params;
  const normalizedCode = orderCode.trim().toUpperCase();

  const found = await getOrderByCode(env.DB, normalizedCode);
  if (!found) {
    return Response.json({ error: "Pesanan tidak ditemukan." }, { status: 404 });
  }

  const [customerSession, accountSession, hasTrack] = await Promise.all([
    getCustomerSession(request, env.DB),
    getCustomerAccountSession(request, env.DB),
    hasTrackingSessionAccess(request, env.DB, normalizedCode),
  ]);

  const canAccess = canAccessOrderTracking({
    isAdmin: false,
    hasTrackingSession: hasTrack,
    customerSessionId: customerSession?.id ?? null,
    customerAccountId: accountSession?.id ?? null,
    orderCustomerSessionId: found.customerSessionId,
    orderCustomerAccountId: found.customerAccountId,
  });

  if (!canAccess) {
    return Response.json(
      { error: "Verifikasi akses tracking diperlukan untuk merespons penawaran." },
      { status: 403 }
    );
  }

  let body: {
    section?: QuoteSectionKey;
    decision?: "approve" | "reject";
    note?: string;
    rejectionReason?: string;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return Response.json({ error: "Payload JSON tidak valid." }, { status: 400 });
  }

  if (!body.section || !VALID_SECTIONS.includes(body.section)) {
    return Response.json(
      { error: "Bagian penawaran harus design, schedule, atau price." },
      { status: 400 }
    );
  }
  if (body.decision !== "approve" && body.decision !== "reject") {
    return Response.json({ error: "Pilihan keputusan penawaran tidak valid." }, { status: 400 });
  }

  const paymentConfig = await getOrInitPaymentConfigInDb(env.DB);
  const result = customerRespondToQuoteSection(
    found.order,
    {
      section: body.section,
      decision: body.decision,
      note: body.note ?? body.rejectionReason,
    },
    new Date(),
    paymentConfig.dpWindowHours
  );

  if (!result.ok) {
    return Response.json({ error: result.error }, { status: 400 });
  }

  const saved = await saveOrderInDb(env.DB, result.order);

  const targets = ["role:admin"];
  if (found.customerSessionId) targets.push(`customer:${found.customerSessionId}`);
  await broadcastChatEvent(env.CHAT_HUB, targets, {
    type: "order:updated",
    orderId: saved.id,
    orderCode: saved.orderCode,
    status: saved.status,
    updatedAt: saved.updatedAt,
  });

  return Response.json(
    { order: saved, journey: getOrderJourney(saved) },
    { status: 200, headers: { "cache-control": "no-store" } }
  );
}
