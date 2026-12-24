import { call } from "@/lib/api/raw";
import type { Page } from "@/lib/types";

/** Counts one visit of a public page. The owner's own visits and robots are left out; nothing about the visitor is sent on. */
export async function POST(request: Request, { params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const done = new Response(null, { status: 204 });
  if (!/^[a-z0-9-]{3,30}$/i.test(username) || /bot|crawl|spider|preview/i.test(request.headers.get("user-agent") ?? "")) return done;
  const mine = await call<Page>("GET", "/v1/pages", { personal: true });
  if (mine.data?.username !== username.toLowerCase()) await call("POST", `/v1/public/pages/${username}/visits`, { anonymous: true });
  return done;
}
