import { type NextRequest, NextResponse } from "next/server";
import { OIDC_COOKIE } from "@/lib/constants";
import { env } from "@/lib/env";
import { signInLocale } from "@/lib/sign-in-link";
import { discover, pkceChallenge, publicUrl, randomToken, safeReturnTo, seal, signInFailed } from "@/lib/oidc";

export async function GET(request: NextRequest) {
  const { APP_URL, OIDC_CLIENT_ID, OIDC_SCOPES } = env();
  const state = randomToken();
  const verifier = randomToken(48);
  const returnTo = safeReturnTo(request.nextUrl.searchParams.get("returnTo"));
  const found = await discover().catch(() => undefined);
  if (!found) return NextResponse.redirect(signInFailed(returnTo)); // Core does not answer

  const authorize = new URL(publicUrl(found.authorization_endpoint));
  authorize.search = new URLSearchParams({
    response_type: "code",
    client_id: OIDC_CLIENT_ID,
    redirect_uri: `${APP_URL}/api/auth/callback`,
    scope: OIDC_SCOPES,
    ui_locales: signInLocale(returnTo),
    state,
    code_challenge: await pkceChallenge(verifier),
    code_challenge_method: "S256",
  }).toString();

  const response = NextResponse.redirect(authorize);
  response.cookies.set(OIDC_COOKIE, await seal({ state, verifier, returnTo }), {
    httpOnly: true,
    secure: APP_URL.startsWith("https://"),
    sameSite: "lax",
    path: "/api/auth",
    maxAge: 600,
  });
  return response;
}
