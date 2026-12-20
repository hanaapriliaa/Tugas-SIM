import { getChatEnv } from "@/lib/server/cf-env";
import { revokeCustomerAccountSession } from "@/lib/server/customer-account";

export async function POST(request: Request) {
  const env = getChatEnv();
  const clearCookie = await revokeCustomerAccountSession(request, env.DB);

  return new Response(JSON.stringify({ authenticated: false }), {
    status: 200,
    headers: {
      "content-type": "application/json",
      "cache-control": "no-store",
      "set-cookie": clearCookie,
    },
  });
}
