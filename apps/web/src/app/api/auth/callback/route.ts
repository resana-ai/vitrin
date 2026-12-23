import { type NextRequest, NextResponse } from "next/server";
import { OIDC_COOKIE, ORG_COOKIE, REFRESH_COOKIE, SESSION_COOKIE } from "@/lib/constants";
import { env } from "@/lib/env";
import { discover, signInFailed, unseal } from "@/lib/oidc";

/** The organisation to work in: last time's if the person still belongs to it, else their first. */
async function activeOrg(token: string, remembered: string | undefined): Promise<string | undefined> {
  const response = await fetch(`${env().API_INTERNAL_URL}/v1/me`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  }).catch(() => undefined);
  if (!response?.ok) return undefined;
  const me = (await response.json()) as { org_id: string | null; orgs: { id: string }[] };
  return me.orgs.some((o) => o.id === remembered) ? remembered : (me.org_id ?? undefined);
}

interface Pending {
  state: string;
  verifier: string;
  returnTo: string;
}

export async function GET(request: NextRequest) {
  const { APP_URL, OIDC_CLIENT_ID, OIDC_CLIENT_SECRET } = env();
  const pending = await unseal<Pending>(request.cookies.get(OIDC_COOKIE)?.value);
  const code = request.nextUrl.searchParams.get("code");
  if (!pending || !code || request.nextUrl.searchParams.get("state") !== pending.state) {
    return NextResponse.redirect(signInFailed(pending?.returnTo));
  }

  const found = await discover().catch(() => undefined);
  if (!found) return NextResponse.redirect(signInFailed(pending.returnTo));
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: `${APP_URL}/api/auth/callback`,
    client_id: OIDC_CLIENT_ID,
    code_verifier: pending.verifier,
  });
  if (OIDC_CLIENT_SECRET) body.set("client_secret", OIDC_CLIENT_SECRET);
  const tokenResponse = await fetch(found.token_endpoint, { method: "POST", body, cache: "no-store" }).catch(() => undefined);
  if (!tokenResponse?.ok) return NextResponse.redirect(signInFailed(pending.returnTo));
  const tokens = (await tokenResponse.json()) as { access_token: string; refresh_token?: string; expires_in?: number };

  const response = NextResponse.redirect(new URL(pending.returnTo, APP_URL));
  response.cookies.set(SESSION_COOKIE, tokens.access_token, {
    httpOnly: true,
    secure: APP_URL.startsWith("https://"),
    sameSite: "lax",
    path: "/",
    maxAge: tokens.expires_in ?? 3600,
  });
  if (tokens.refresh_token) {
    response.cookies.set(REFRESH_COOKIE, tokens.refresh_token, {
      httpOnly: true,
      secure: APP_URL.startsWith("https://"),
      sameSite: "lax",
      path: "/api/auth",
      maxAge: 30 * 86400,
    });
  }
  const org = await activeOrg(tokens.access_token, request.cookies.get(ORG_COOKIE)?.value);
  if (org) {
    response.cookies.set(ORG_COOKIE, org, {
      httpOnly: true,
      secure: APP_URL.startsWith("https://"),
      sameSite: "lax",
      path: "/",
      maxAge: 365 * 86400,
    });
  }
  response.cookies.delete({ name: OIDC_COOKIE, path: "/api/auth" });
  return response;
}
