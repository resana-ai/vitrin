import { type NextRequest, NextResponse } from "next/server";
import { env } from "@/lib/env";
import { isShareToken, sharePass } from "@/lib/share-pass";

/** The PDF behind a share link, made for this visit; no address of the file exists that could be passed on. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!isShareToken(token)) return new NextResponse(null, { status: 404 });
  const lang = request.nextUrl.searchParams.get("lang") === "en" ? "en" : "fa";
  const answer = await fetch(`${env().API_INTERNAL_URL}/v1/public/share/${token}/download?lang=${lang}`, {
    headers: await sharePass(token),
    cache: "no-store",
    signal: AbortSignal.timeout(100_000),
  }).catch(() => undefined);
  if (!answer?.ok) return new NextResponse(null, { status: answer?.status ?? 504 });
  return new NextResponse(answer.body, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": answer.headers.get("content-disposition") ?? "attachment",
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
