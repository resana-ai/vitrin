import { z } from "zod";

/**
 * Real-user Web Vitals and browser errors go to our own collector (handbook §16.2) — never to a
 * third-party analytics service. Values are logged as JSON lines and scraped by the OTel collector.
 */
const Vital = z.object({
  name: z.enum(["LCP", "INP", "CLS", "FCP", "TTFB"]),
  value: z.number().nonnegative(),
  route: z.string().max(200),
});

export async function POST(request: Request) {
  const parsed = Vital.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new Response(null, { status: 204 });
  console.log(JSON.stringify({ event: "web_vital", service: "vitrin-web", ...parsed.data }));
  return new Response(null, { status: 204 });
}
