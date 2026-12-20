import { listActiveBannersInDb } from "@/lib/server/banner-repo";
import { getChatEnv } from "@/lib/server/cf-env";

export async function GET() {
  const env = getChatEnv();
  const banners = await listActiveBannersInDb(env.DB);
  return Response.json(
    { banners, serverTime: new Date().toISOString() },
    {
      status: 200,
      headers: { "cache-control": "public, max-age=30, stale-while-revalidate=60" },
    }
  );
}
