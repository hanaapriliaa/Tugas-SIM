import { getAdminSession } from "@/lib/server/auth";
import { reorderBannersInDb } from "@/lib/server/banner-repo";
import { getChatEnv } from "@/lib/server/cf-env";

export async function PUT(request: Request) {
  const env = getChatEnv();
  const admin = await getAdminSession(request, env.DB);
  if (!admin) {
    return Response.json({ error: "Autentikasi admin diperlukan." }, { status: 401 });
  }

  let body: { orderedIds?: string[] };
  try {
    body = (await request.json()) as { orderedIds?: string[] };
  } catch {
    return Response.json({ error: "Payload JSON tidak valid." }, { status: 400 });
  }

  if (!Array.isArray(body.orderedIds) || body.orderedIds.length === 0) {
    return Response.json({ error: "Daftar urutan banner wajib diisi." }, { status: 400 });
  }

  const banners = await reorderBannersInDb(env.DB, body.orderedIds);
  return Response.json(
    { banners },
    { status: 200, headers: { "cache-control": "no-store" } }
  );
}
