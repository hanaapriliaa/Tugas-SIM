import { getChatEnv } from "@/lib/server/cf-env";
import { getCustomerAccountSession } from "@/lib/server/customer-account";

export async function GET(request: Request) {
  const env = getChatEnv();
  const account = await getCustomerAccountSession(request, env.DB);

  if (!account) {
    return Response.json(
      { authenticated: false, account: null },
      { status: 200, headers: { "cache-control": "no-store" } }
    );
  }

  return Response.json(
    {
      authenticated: true,
      account: {
        id: account.id,
        phone: account.phoneDisplay,
        phoneNorm: account.phoneNorm,
        fullName: account.fullName,
        email: account.email,
        delivery: account.delivery ?? null,
        createdAt: account.createdAt,
      },
      serverTime: new Date().toISOString(),
    },
    { status: 200, headers: { "cache-control": "no-store" } }
  );
}
