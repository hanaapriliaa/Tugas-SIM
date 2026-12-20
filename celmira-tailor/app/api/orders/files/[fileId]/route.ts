import { canAccessOrderTracking } from "@/lib/tracking-access";
import { getAdminSession, getCustomerSession } from "@/lib/server/auth";
import { getChatEnv } from "@/lib/server/cf-env";
import { getCustomerAccountSession } from "@/lib/server/customer-account";
import { hasAnyValidTrackingSession, hasTrackingSessionAccess } from "@/lib/server/order-repo";
import { getOrderFileWithOwner, readOrderFileContent } from "@/lib/server/order-storage";

type RouteContext = {
  params: Promise<{ fileId: string }>;
};

export async function GET(request: Request, context: RouteContext) {
  const env = getChatEnv();
  const { fileId } = await context.params;

  const [adminSession, customerSession, accountSession] = await Promise.all([
    getAdminSession(request, env.DB),
    getCustomerSession(request, env.DB),
    getCustomerAccountSession(request, env.DB),
  ]);

  const record = await getOrderFileWithOwner(env.DB, fileId);
  if (!record) {
    return Response.json({ error: "File pesanan tidak ditemukan." }, { status: 404 });
  }

  let isAuthorized = Boolean(adminSession);

  if (!isAuthorized && record.kind === "qris") {
    const hasTrack = await hasAnyValidTrackingSession(request, env.DB);
    isAuthorized = Boolean(customerSession) || Boolean(accountSession) || hasTrack;
  } else if (!isAuthorized) {
    const ownsByTracking = record.orderCode
      ? await hasTrackingSessionAccess(request, env.DB, record.orderCode)
      : false;
    isAuthorized = canAccessOrderTracking({
      isAdmin: false,
      hasTrackingSession: ownsByTracking,
      customerSessionId: customerSession?.id ?? null,
      customerAccountId: accountSession?.id ?? null,
      orderCustomerSessionId: record.customerSessionId,
      orderCustomerAccountId: record.customerAccountId,
    });
  }

  if (!isAuthorized) {
    const hasAnyAuth =
      Boolean(adminSession) ||
      Boolean(customerSession) ||
      Boolean(accountSession) ||
      (await hasAnyValidTrackingSession(request, env.DB));
    return Response.json(
      {
        error: hasAnyAuth
          ? "Anda tidak memiliki izin mengakses file pesanan ini."
          : "Autentikasi atau verifikasi akses tracking diperlukan untuk melihat file ini.",
      },
      { status: hasAnyAuth ? 403 : 401 }
    );
  }

  const content = await readOrderFileContent(env.DB, env.CHAT_ATTACHMENTS, record);
  if (!content) {
    return Response.json(
      { error: "File tidak ditemukan pada penyimpanan server." },
      { status: 404 }
    );
  }

  const headers = new Headers();
  headers.set("content-type", record.mimeType);
  headers.set("content-length", String(record.sizeBytes));
  headers.set("cache-control", "private, max-age=3600");
  headers.set("x-content-type-options", "nosniff");
  headers.set("content-disposition", `inline; filename="${record.fileName.replace(/"/g, "")}"`);

  const responseBody =
    content.body instanceof Uint8Array
      ? new Uint8Array(content.body).buffer
      : content.body;

  return new Response(responseBody, { status: 200, headers });
}
