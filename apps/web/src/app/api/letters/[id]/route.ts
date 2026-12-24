import type { NextRequest } from "next/server";
import { env } from "@/lib/env";
import { sessionToken } from "@/lib/upload";

/** A cover letter as a PDF, made for this request in the design of its résumé. */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const token = await sessionToken();
  if (!token || !/^[0-9a-f-]{36}$/i.test(id)) return new Response(null, { status: 404 });
  const answer = await fetch(`${env().API_INTERNAL_URL}/v1/cover-letters/${id}/file`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
    signal: AbortSignal.timeout(100_000),
  }).catch(() => undefined);
  if (!answer?.ok) return new Response(null, { status: answer?.status ?? 504 });
  return new Response(answer.body, {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": 'attachment; filename="letter.pdf"', "Cache-Control": "no-store" },
  });
}
