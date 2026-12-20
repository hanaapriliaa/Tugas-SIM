import { getChatEnv } from "@/lib/server/cf-env";
import { buildClearCookieHeader, getCookieFromRequest, isSecureRequest } from "@/lib/server/auth";
import {
  createCustomerAccountSession,
  upsertCustomerAccountByGoogle,
} from "@/lib/server/customer-account";
import { GOOGLE_OAUTH_STATE_COOKIE } from "../route";

function redirectWithError(origin: string, redirectTo: string, errorCode: string, clearCookie: string) {
  const target = new URL(redirectTo, origin);
  target.searchParams.set("google_error", errorCode);
  return new Response(null, {
    status: 302,
    headers: {
      location: target.toString(),
      "set-cookie": clearCookie,
      "cache-control": "no-store",
    },
  });
}

export async function GET(request: Request) {
  const env = getChatEnv();
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const oauthError = url.searchParams.get("error");
  const clearStateCookie = buildClearCookieHeader(GOOGLE_OAUTH_STATE_COOKIE, isSecureRequest(request));

  let expectedState = "";
  let redirectTo = "/akun";
  const rawStateCookie = getCookieFromRequest(request, GOOGLE_OAUTH_STATE_COOKIE);
  if (rawStateCookie) {
    try {
      const parsed = JSON.parse(decodeURIComponent(rawStateCookie)) as {
        state?: string;
        redirectTo?: string;
      };
      expectedState = parsed.state ?? "";
      if (parsed.redirectTo && parsed.redirectTo.startsWith("/") && !parsed.redirectTo.startsWith("//")) {
        redirectTo = parsed.redirectTo;
      }
    } catch {
      expectedState = "";
    }
  }

  if (oauthError || !code || !state || !expectedState || state !== expectedState) {
    return redirectWithError(url.origin, redirectTo, "oauth_cancelled", clearStateCookie);
  }

  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
    return redirectWithError(url.origin, redirectTo, "not_configured", clearStateCookie);
  }

  const callbackUrl = new URL("/api/customer/auth/google/callback", url.origin).toString();
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: callbackUrl,
      grant_type: "authorization_code",
    }).toString(),
  });

  if (!tokenRes.ok) {
    return redirectWithError(url.origin, redirectTo, "token_exchange_failed", clearStateCookie);
  }

  const tokenData = (await tokenRes.json()) as { access_token?: string };
  if (!tokenData.access_token) {
    return redirectWithError(url.origin, redirectTo, "token_missing", clearStateCookie);
  }

  const userRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { authorization: `Bearer ${tokenData.access_token}` },
  });
  if (!userRes.ok) {
    return redirectWithError(url.origin, redirectTo, "userinfo_failed", clearStateCookie);
  }

  const userInfo = (await userRes.json()) as {
    sub?: string;
    email?: string;
    name?: string;
  };
  if (!userInfo.sub || !userInfo.email) {
    return redirectWithError(url.origin, redirectTo, "userinfo_incomplete", clearStateCookie);
  }

  const account = await upsertCustomerAccountByGoogle(env.DB, {
    googleSub: userInfo.sub,
    email: userInfo.email,
    fullName: userInfo.name ?? null,
  });

  const { setCookieHeader } = await createCustomerAccountSession(request, env.DB, account.id);
  const target = new URL(redirectTo, url.origin);

  const headers = new Headers();
  headers.set("location", target.toString());
  headers.set("cache-control", "no-store");
  headers.append("set-cookie", clearStateCookie);
  headers.append("set-cookie", setCookieHeader);

  return new Response(null, { status: 302, headers });
}
