import type { NextRequest } from "next/server";
import { call } from "@/lib/api/raw";
import { sameOrigin, sessionToken, upstream } from "@/lib/upload";

const LIMIT = 8 * 1024 * 1024;

export async function GET() {
  const { data, error, response } = await call("GET", "/v1/photos");
  return Response.json(data ?? error ?? {}, { status: response.status, headers: { "Cache-Control": "no-store" } });
}

/** A portrait, on to the API, which draws it anew without what the camera wrote into it. */
export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return Response.json({ code: "FORBIDDEN" }, { status: 403 });
  const token = await sessionToken();
  if (!token) return Response.json({ code: "UNAUTHORIZED" }, { status: 401 });
  if (Number(request.headers.get("content-length") ?? 0) > LIMIT + 4096) return Response.json({ code: "FILE_TOO_LARGE" }, { status: 413 });
  const file = (await request.formData()).get("file");
  if (!(file instanceof File) || !file.size) return Response.json({ code: "VALIDATION_FAILED" }, { status: 422 });
  if (file.size > LIMIT) return Response.json({ code: "FILE_TOO_LARGE" }, { status: 413 });
  const out = new FormData();
  out.set("file", file, file.name);
  return upstream("/v1/photos", token, out, 30);
}
