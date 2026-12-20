import { computeAdminAnalytics, parseAnalyticsRange } from "@/lib/admin-analytics";
import { getOrInitProductionCapacityInDb } from "@/lib/server/admin-repo";
import { getAdminSession } from "@/lib/server/auth";
import { getChatEnv } from "@/lib/server/cf-env";
import { listAllOrdersInDb } from "@/lib/server/order-repo";

export async function GET(request: Request) {
  const env = getChatEnv();
  const admin = await getAdminSession(request, env.DB);
  if (!admin) {
    return Response.json({ error: "Autentikasi admin diperlukan." }, { status: 401 });
  }

  const url = new URL(request.url);
  const range = parseAnalyticsRange(url.searchParams.get("range"));

  const [orders, capacity] = await Promise.all([
    listAllOrdersInDb(env.DB),
    getOrInitProductionCapacityInDb(env.DB),
  ]);

  const analytics = computeAdminAnalytics(orders, capacity, {
    range,
    now: new Date(),
  });

  return Response.json(analytics, {
    status: 200,
    headers: {
      "cache-control": "private, max-age=15",
    },
  });
}
