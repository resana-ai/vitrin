import type { NextRequest, NextResponse } from "next/server";

/**
 * Preserve the raw listening origin for same-site locale rewrites. The router compares with
 * request.url, while nextUrl aliases IPv4 and IPv6 loopback addresses to localhost.
 * Never build an origin from the incoming Host or X-Forwarded-Host header.
 */
export function keepInternal(response: NextResponse, request: NextRequest): NextResponse {
  const target = response.headers.get("x-middleware-rewrite");
  if (target) {
    const original = new URL(request.url);
    const proxyOrigin = new URL(request.nextUrl.origin);
    const url = new URL(target, original);
    const numericLoopback = original.hostname === "[::1]" || /^127(?:\.\d{1,3}){3}$/.test(original.hostname);
    const aliased = numericLoopback && proxyOrigin.hostname === "localhost" &&
      proxyOrigin.port === original.port && proxyOrigin.protocol === original.protocol;
    if (url.origin === original.origin || (aliased && url.origin === proxyOrigin.origin)) {
      const destination = aliased ? original : proxyOrigin;
      destination.pathname = url.pathname;
      destination.search = url.search;
      response.headers.set("x-middleware-rewrite", destination.href);
    }
  }
  return response;
}
