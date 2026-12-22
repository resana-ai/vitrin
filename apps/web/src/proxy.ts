// Next.js 16 renamed middleware.ts to proxy.ts: locale routing (next-intl) + a session gate.
import { type NextRequest, NextResponse } from "next/server";
import createMiddleware from "next-intl/middleware";
import { SESSION_COOKIE } from "./lib/constants";
import { keepInternal } from "./lib/keep-internal";
import { routing } from "./i18n/routing";

const intl = createMiddleware(routing);

/** Pages that need "Sign in with Resana" (paths without the locale prefix). */
const PROTECTED = [/^\/(resumes|import|facts|tailor|letters|exports|shares|page|support|account|console|working)(\/|$)/];

export default function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const bare = pathname.replace(/^\/(fa|en)(?=\/|$)/, "") || "/";
  if (PROTECTED.some((pattern) => pattern.test(bare)) && !request.cookies.has(SESSION_COOKIE)) {
    // a browser shows the refresh token only to /api/auth, so that route decides: renew the session, or sign in
    const login = new URL("/api/auth/refresh", request.url);
    login.searchParams.set("returnTo", `${pathname}${search}`);
    return NextResponse.redirect(login);
  }
  return keepInternal(intl(request), request);
}

export const config = {
  matcher: ["/", "/((?!api|_next|_vercel|.*\\..*).*)"],
};
