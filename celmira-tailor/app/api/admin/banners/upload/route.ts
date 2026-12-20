import { getAdminSession } from "@/lib/server/auth";
import { validateBannerImageBytes } from "@/lib/server/banner-repo";
import { getChatEnv } from "@/lib/server/cf-env";

export async function POST(request: Request) {
  const env = getChatEnv();
  const admin = await getAdminSession(request, env.DB);
  if (!admin) {
    return Response.json({ error: "Autentikasi admin diperlukan." }, { status: 401 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return Response.json({ error: "Form data upload tidak valid." }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return Response.json({ error: "File poster wajib disertakan." }, { status: 400 });
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const validation = validateBannerImageBytes(bytes);
  if (!validation.ok) {
    return Response.json({ error: validation.error }, { status: 400 });
  }

  const ext =
    validation.mimeType === "image/png"
      ? "png"
      : validation.mimeType === "image/webp"
        ? "webp"
        : "jpg";
  const imageKey = `banners/${crypto.randomUUID()}.${ext}`;

  await env.CHAT_ATTACHMENTS.put(imageKey, bytes, {
    httpMetadata: { contentType: validation.mimeType },
  });

  return Response.json(
    { imageKey, mimeType: validation.mimeType, sizeBytes: bytes.byteLength },
    { status: 201, headers: { "cache-control": "no-store" } }
  );
}
