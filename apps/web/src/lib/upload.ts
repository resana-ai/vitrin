import "server-only";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE } from "./constants";
import { env } from "./env";

/** Route handlers have no protection of their own against another site posting to them. */
export function sameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!origin) return request.headers.get("sec-fetch-site") === "same-origin";
  return URL.canParse(origin) && new URL(origin).host === host;
}

export const sessionToken = async () => (await cookies()).get(SESSION_COOKIE)?.value;

/** Sends a form on with the person's own token and gives back the API's answer. */
export async function upstream(path: string, token: string, body: FormData, seconds: number): Promise<Response> {
  const answer = await fetch(`${env().API_INTERNAL_URL}${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body,
    cache: "no-store",
    signal: AbortSignal.timeout(seconds * 1000),
  }).catch(() => undefined);
  if (!answer) return Response.json({ code: "UNAVAILABLE" }, { status: 504, headers: { "Cache-Control": "no-store" } });
  return new Response(await answer.text(), {
    status: answer.status,
    headers: { "Content-Type": answer.headers.get("content-type") ?? "application/json", "Cache-Control": "no-store" },
  });
}
