import { getBannerByIdInDb } from "@/lib/server/banner-repo";
import { getChatEnv } from "@/lib/server/cf-env";

type RouteContext = {
  params: Promise<{ bannerId: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  const env = getChatEnv();
  const { bannerId } = await context.params;
  const banner = await getBannerByIdInDb(env.DB, bannerId);
  if (!banner) {
    return Response.json({ error: "Banner tidak ditemukan." }, { status: 404 });
  }

  const obj = await env.CHAT_ATTACHMENTS.get(banner.imageKey);
  if (!obj) {
    return Response.json({ error: "Gambar banner tidak ditemukan." }, { status: 404 });
  }

  const headers = new Headers();
  obj.writeHttpMetadata?.(headers);
  if (!headers.has("content-type")) {
    headers.set("content-type", "image/jpeg");
  }
  headers.set("cache-control", "public, max-age=3600");

  return new Response(obj.body, { status: 200, headers });
}
