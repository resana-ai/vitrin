import type { NextRequest } from "next/server";
import { sameOrigin, sessionToken, upstream } from "@/lib/upload";

const MB = 1024 * 1024;
const LIMITS: Record<string, number> = { cv_file: 10 * MB, linkedin_export: 50 * MB, resume_file: MB, text: 0, github: 0 };

const problem = (status: number, code: string) => Response.json({ status, code }, { status, headers: { "Cache-Control": "no-store" } });

/** A file, pasted text or an account name, on to the API with the person's own token. */
export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return problem(403, "FORBIDDEN");
  const token = await sessionToken();
  if (!token) return problem(401, "UNAUTHORIZED");
  if (Number(request.headers.get("content-length") ?? 0) > LIMITS.linkedin_export! + 4096) return problem(413, "FILE_TOO_LARGE");
  const form = await request.formData();
  const kind = String(form.get("kind") ?? "");
  const limit = LIMITS[kind];
  if (limit === undefined) return problem(422, "VALIDATION_FAILED");
  const out = new FormData();
  if (limit) {
    const file = form.get("file");
    if (!(file instanceof File) || !file.size) return problem(422, "VALIDATION_FAILED");
    if (file.size > limit) return problem(413, "FILE_TOO_LARGE");
    out.set("file", file, file.name);
  } else out.set("text", String(form.get("text") ?? ""));
  // a file made for exchange is only read; the person looks at it and keeps it as a résumé or not
  if (kind === "resume_file") return upstream("/v1/resumes/read", token, out, 30);
  out.set("kind", kind);
  out.set("background", "true"); // its page shows when it is read
  return upstream("/v1/imports", token, out, 60);
}
