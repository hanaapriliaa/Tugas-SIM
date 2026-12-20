import { getChatEnv } from "@/lib/server/cf-env";
import { buildSetCookieHeader, generateOpaqueToken, isSecureRequest } from "@/lib/server/auth";

export const GOOGLE_OAUTH_STATE_COOKIE = "celmira_google_oauth_state";

function sanitizeRedirectPath(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/akun";
  return raw;
}

export async function GET(request: Request) {
  const env = getChatEnv();
  const url = new URL(request.url);
  const redirectTo = sanitizeRedirectPath(url.searchParams.get("redirect"));

  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
    const fallback = new URL(redirectTo, url.origin);
    fallback.searchParams.set("google_error", "not_configured");
    return Response.redirect(fallback.toString(), 302);
  }

  const state = generateOpaqueToken(16);
  const statePayload = JSON.stringify({ state, redirectTo });
  const encodedStateCookie = encodeURIComponent(statePayload);

  const callbackUrl = new URL("/api/customer/auth/google/callback", url.origin).toString();
  const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authUrl.searchParams.set("client_id", env.GOOGLE_CLIENT_ID);
  authUrl.searchParams.set("redirect_uri", callbackUrl);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", "openid email profile");
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("prompt", "select_account");

  const cookieHeader = buildSetCookieHeader(
    GOOGLE_OAUTH_STATE_COOKIE,
    encodedStateCookie,
    { maxAgeSeconds: 600, secure: isSecureRequest(request) }
  );

  return new Response(null, {
    status: 302,
    headers: {
      location: authUrl.toString(),
      "set-cookie": cookieHeader,
      "cache-control": "no-store",
    },
  });
}
