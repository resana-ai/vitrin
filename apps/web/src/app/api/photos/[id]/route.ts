import type { NextRequest } from "next/server";
import { call } from "@/lib/api/raw";
import { env } from "@/lib/env";
import { sameOrigin, sessionToken } from "@/lib/upload";

type Context = { params: Promise<{ id: string }> };
const valid = (id: string) => /^[0-9a-f-]{36}$/i.test(id);

export async function GET(_: NextRequest, { params }: Context) {
  const { id } = await params;
  const token = await sessionToken();
  if (!token || !valid(id)) return new Response(null, { status: token ? 404 : 401 });
  const answer = await fetch(`${env().API_INTERNAL_URL}/v1/photos/${id}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  }).catch(() => undefined);
  if (!answer?.ok) return new Response(null, { status: answer?.status ?? 504 });
  return new Response(answer.body, { headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, no-store" } });
}

export async function DELETE(request: NextRequest, { params }: Context) {
  const { id } = await params;
  if (!sameOrigin(request)) return new Response(null, { status: 403 });
  if (!valid(id)) return new Response(null, { status: 404 });
  const { response } = await call("DELETE", `/v1/photos/${id}`);
  return new Response(null, { status: response.status });
}
