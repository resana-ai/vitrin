import { type NextRequest, NextResponse } from "next/server";
import { ORG_COOKIE, REFRESH_COOKIE, RENEWED_COOKIE, SESSION_COOKIE } from "@/lib/constants";
import { env } from "@/lib/env";
import { discover, publicUrl } from "@/lib/oidc";
import { endRenewal } from "@/lib/renewal";

export async function POST(request: NextRequest) {
  const { APP_URL, OIDC_CLIENT_ID, OIDC_ISSUER } = env();
  const refresh = request.cookies.get(REFRESH_COOKIE)?.value;
  if (refresh) {
    await endRenewal(refresh).catch(() => undefined);
    // Core ends every token of this sign-in; when it does not answer, the person is signed out here all the same
    await fetch(`${OIDC_ISSUER}/oauth/revoke`, {
      method: "POST",
      body: new URLSearchParams({ token: refresh, token_type_hint: "refresh_token", client_id: OIDC_CLIENT_ID }),
      cache: "no-store",
      signal: AbortSignal.timeout(5_000),
    }).catch(() => undefined);
  }
  const { end_session_endpoint } = await discover().catch(() => ({ end_session_endpoint: undefined }));
  const target = end_session_endpoint
    ? `${publicUrl(end_session_endpoint)}?post_logout_redirect_uri=${encodeURIComponent(APP_URL)}`
    : APP_URL;
  const response = NextResponse.redirect(target, { status: 303 });
  response.cookies.delete(SESSION_COOKIE);
  response.cookies.delete(ORG_COOKIE);
  // it lives on another path; left behind, it would sign the next person at this computer in as this one
  response.cookies.delete({ name: REFRESH_COOKIE, path: "/api/auth" });
  response.cookies.delete({ name: RENEWED_COOKIE, path: "/api/auth" });
  return response;
}
