import { NextResponse } from "next/server";
import { call } from "@/lib/api/raw";

/** Everything Vitrin holds about the signed-in person, as a file. */
export async function GET() {
  const { data, response } = await call("GET", "/v1/me/export", { personal: true });
  if (!data) return NextResponse.json({ title: "Export failed", status: response.status }, { status: response.status });
  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="vitrin-data.json"',
      "Cache-Control": "no-store",
    },
  });
}
