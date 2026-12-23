import { type NextRequest, NextResponse } from "next/server";
import { REFRESH_COOKIE, RENEWED_COOKIE, SESSION_COOKIE } from "@/lib/constants";
import { env } from "@/lib/env";
import { discover, safeReturnTo, signInFailed } from "@/lib/oidc";
import { shareRenewal } from "@/lib/renewal";

interface Tokens {
  access_token: string;
  refresh_token?: string;
  expires_in?: number;
}

async function exchange(refresh: string): Promise<Tokens | null> {
  // Bound discovery and the exchange together so a slow issuer cannot outlast the renewal lease.
  const signal = AbortSignal.timeout(10_000);
  const { OIDC_CLIENT_ID, OIDC_CLIENT_SECRET } = env();
  const { token_endpoint } = await discover();
  const body = new URLSearchParams({ grant_type: "refresh_token", refresh_token: refresh, client_id: OIDC_CLIENT_ID });
  if (OIDC_CLIENT_SECRET) body.set("client_secret", OIDC_CLIENT_SECRET);
  const answer = await fetch(token_endpoint, { method: "POST", body, cache: "no-store", redirect: "error", signal });
  if (answer.status >= 500 || answer.status === 429 || answer.status === 408) throw new Error("Renewal unavailable");
  if (!answer.ok) return null;
  const tokens = (await answer.json()) as Tokens;
  if (typeof tokens.access_token !== "string" || !tokens.access_token) throw new Error("Missing access token");
  return tokens;
}

/** Share the one-use refresh token across concurrent tabs and web replicas. */
export async function GET(request: NextRequest) {
  const { APP_URL } = env();
  const returnTo = safeReturnTo(request.nextUrl.searchParams.get("returnTo"));
  const refresh = request.cookies.get(REFRESH_COOKIE)?.value;
  const again = new URL(`/api/auth/login?returnTo=${encodeURIComponent(returnTo)}`, APP_URL);
  if (!refresh) return NextResponse.redirect(again);
  let tokens: Tokens | null;
  try {
    // A recently renewed browser can collect an existing reply, but must not rotate again.
    tokens = await shareRenewal(refresh, () => exchange(refresh), request.cookies.has(RENEWED_COOKIE));
  } catch {
    return NextResponse.redirect(signInFailed(returnTo));
  }
  if (!tokens) {
    const response = NextResponse.redirect(again);
    response.cookies.delete({ name: REFRESH_COOKIE, path: "/api/auth" });
    return response;
  }
  const secure = APP_URL.startsWith("https://");
  const response = NextResponse.redirect(new URL(returnTo, APP_URL));
  response.cookies.set(SESSION_COOKIE, tokens.access_token, { httpOnly: true, secure, sameSite: "lax", path: "/", maxAge: tokens.expires_in ?? 900 });
  response.cookies.set(RENEWED_COOKIE, "1", { httpOnly: true, secure, sameSite: "lax", path: "/api/auth", maxAge: 10 });
  if (tokens.refresh_token) {
    response.cookies.set(REFRESH_COOKIE, tokens.refresh_token, { httpOnly: true, secure, sameSite: "lax", path: "/api/auth", maxAge: 30 * 86400 });
  }
  return response;
}
