import { getAdminSession } from "@/lib/server/auth";
import { deleteBannerInDb, updateBannerInDb } from "@/lib/server/banner-repo";
import { getChatEnv } from "@/lib/server/cf-env";

type RouteContext = {
  params: Promise<{ bannerId: string }>;
};

export async function PATCH(request: Request, context: RouteContext) {
  const env = getChatEnv();
  const admin = await getAdminSession(request, env.DB);
  if (!admin) {
    return Response.json({ error: "Autentikasi admin diperlukan." }, { status: 401 });
  }

  const { bannerId } = await context.params;
  let body: {
    imageKey?: string;
    altText?: string;
    linkPath?: string | null;
    isActive?: boolean;
    startAt?: string | null;
    endAt?: string | null;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return Response.json({ error: "Payload JSON tidak valid." }, { status: 400 });
  }

  const result = await updateBannerInDb(env.DB, bannerId, body);
  if (!result.ok) {
    return Response.json({ error: result.error }, { status: result.status });
  }

  return Response.json(
    { banner: result.banner },
    { status: 200, headers: { "cache-control": "no-store" } }
  );
}

export async function DELETE(request: Request, context: RouteContext) {
  const env = getChatEnv();
  const admin = await getAdminSession(request, env.DB);
  if (!admin) {
    return Response.json({ error: "Autentikasi admin diperlukan." }, { status: 401 });
  }

  const { bannerId } = await context.params;
  const result = await deleteBannerInDb(env.DB, env.CHAT_ATTACHMENTS, bannerId);
  if (!result.ok) {
    return Response.json({ error: result.error }, { status: result.status });
  }

  return Response.json({ ok: true }, { status: 200, headers: { "cache-control": "no-store" } });
}
