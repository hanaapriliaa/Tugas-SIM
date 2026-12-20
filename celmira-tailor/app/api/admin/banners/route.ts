import { getAdminSession } from "@/lib/server/auth";
import { createBannerInDb, listAllBannersInDb } from "@/lib/server/banner-repo";
import { getChatEnv } from "@/lib/server/cf-env";

export async function GET(request: Request) {
  const env = getChatEnv();
  const admin = await getAdminSession(request, env.DB);
  if (!admin) {
    return Response.json({ error: "Autentikasi admin diperlukan." }, { status: 401 });
  }

  const banners = await listAllBannersInDb(env.DB);
  return Response.json(
    { banners, serverTime: new Date().toISOString() },
    { status: 200, headers: { "cache-control": "no-store" } }
  );
}

export async function POST(request: Request) {
  const env = getChatEnv();
  const admin = await getAdminSession(request, env.DB);
  if (!admin) {
    return Response.json({ error: "Autentikasi admin diperlukan." }, { status: 401 });
  }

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

  const result = await createBannerInDb(env.DB, {
    imageKey: typeof body.imageKey === "string" ? body.imageKey : "",
    altText: typeof body.altText === "string" ? body.altText : "",
    linkPath: body.linkPath ?? null,
    isActive: body.isActive,
    startAt: body.startAt ?? null,
    endAt: body.endAt ?? null,
  });

  if (!result.ok) {
    return Response.json({ error: result.error }, { status: result.status });
  }

  return Response.json(
    { banner: result.banner },
    { status: 201, headers: { "cache-control": "no-store" } }
  );
}
