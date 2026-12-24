import type { NextRequest } from "next/server";
import { call } from "@/lib/api/raw";

/** The pages of a saved résumé as pictures; the editor asks after each save. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response(null, { status: 404 });
  const language = request.nextUrl.searchParams.get("lang") === "en" ? "en" : "fa";
  const search = request.nextUrl.searchParams;
  const query = search.get("audience") === "recipient"
    ? { language, audience: "recipient", show_contacts: search.get("show_contacts") === "true" ? "true" : "false" }
    : { language };
  const { data, error, response } = await call("GET", `/v1/resumes/${id}/preview`, { query, seconds: 60 });
  return Response.json(data ?? error ?? {}, { status: response.status, headers: { "Cache-Control": "no-store" } });
}
