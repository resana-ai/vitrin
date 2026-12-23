import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { ORG_COOKIE, SESSION_COOKIE } from "@/lib/constants";
import { copilotContext, copilotUrl } from "@/lib/copilot";
import { env } from "@/lib/env";
import { getMe } from "@/lib/session";

/**
 * `/api/copilot/*` → Resana Core, for the Copilot dock and the AI parts of a page. Only the six
 * calls they make pass, each with the signed-in person's own token and organisation, so Core
 * applies the permissions it applies everywhere else. Without the stack there is nothing to call.
 */
const ROUTES: {
  method: "GET" | "POST";
  pattern: RegExp;
  target: (match: RegExpMatchArray) => string;
  timeout: number;
}[] = [
  { method: "POST", pattern: /^runs$/, target: () => "/platform/v1/copilot/runs", timeout: 20_000 },
  {
    method: "GET",
    pattern: /^runs\/([A-Za-z0-9_-]{1,64})$/,
    target: (match) => `/platform/v1/copilot/runs/${match[1]}`,
    timeout: 15_000,
  },
  {
    method: "POST",
    pattern: /^runs\/([A-Za-z0-9_-]{1,64})\/decisions$/,
    target: (match) => `/platform/v1/copilot/runs/${match[1]}/decisions`,
    timeout: 20_000,
  },
  { method: "POST", pattern: /^assist$/, target: () => "/platform/v1/ai/assist", timeout: 70_000 },
  { method: "POST", pattern: /^refine$/, target: () => "/platform/v1/ai/refine", timeout: 70_000 },
  { method: "POST", pattern: /^classify$/, target: () => "/platform/v1/ai/classify", timeout: 70_000 },
];
const LIMIT = 40_000;

function problem(status: number, title: string): Response {
  return new Response(JSON.stringify({ type: "about:blank", title, status }), {
    status,
    headers: { "Content-Type": "application/problem+json", "Cache-Control": "no-store" },
  });
}

/** A browser sends Origin with every POST; it must be this site's own. */
function sameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return request.headers.get("sec-fetch-site") === "same-origin";
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

async function handle(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  if (!copilotUrl()) return problem(404, "Not found");
  const base = env().OIDC_ISSUER.replace(/\/+$/, "");
  // Match decoded segments before joining, so a single value cannot supply a route.
  const { path } = await params;
  if (!path.length || path.length > 3 || path.some((part) => !/^[a-zA-Z0-9_-]{1,64}$/.test(part))) {
    return problem(404, "Not found");
  }
  const joined = path.join("/");
  let match: RegExpMatchArray | null = null;
  const route = ROUTES.find((candidate) => {
    if (candidate.method !== request.method) return false;
    match = joined.match(candidate.pattern);
    return match !== null;
  });
  if (!route || !match) return problem(404, "Not found");
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return problem(401, "Sign in first");
  const headers: Record<string, string> = { Authorization: `Bearer ${token}`, Accept: "application/json" };
  let body: string | undefined;
  if (request.method === "POST") {
    if (!sameOrigin(request)) return problem(403, "Cross-site request refused");
    const type = request.headers.get("content-type")?.split(";", 1)[0]?.trim().toLowerCase();
    if (type !== "application/json") return problem(415, "JSON only");
    if (Number(request.headers.get("content-length")) > LIMIT) return problem(413, "Request too large");
    body = await request.text();
    if (new TextEncoder().encode(body).length > LIMIT) return problem(413, "Request too large");
    headers["Content-Type"] = "application/json";
  }
  // The profile endpoint may fall back to the first remaining membership. An old
  // choice must never move a run or an approval to a different workspace.
  const choice = jar.get(ORG_COOKIE)?.value;
  let person: Awaited<ReturnType<typeof getMe>>;
  try {
    person = await getMe();
  } catch {
    return problem(503, "Could not verify the current workspace");
  }
  if (!person) return problem(401, "Sign in first");
  const context = copilotContext(person.org_id, person.orgs);
  if (!context || (choice !== undefined && choice !== context.org)) {
    return problem(403, "Choose a current workspace before using the assistant");
  }
  headers["X-Resana-Org"] = context.org;
  try {
    const upstream = await fetch(`${base}${route.target(match)}`, {
      method: request.method,
      headers,
      ...(body === undefined ? {} : { body }),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(route.timeout),
    });
    return new Response(await upstream.text(), {
      status: upstream.status,
      headers: {
        "Content-Type": upstream.headers.get("content-type") ?? "application/json",
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return problem(504, "Resana Core did not answer in time");
  }
}

export { handle as GET, handle as POST };
