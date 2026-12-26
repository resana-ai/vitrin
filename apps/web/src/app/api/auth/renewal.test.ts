// @vitest-environment node
import { randomUUID } from "node:crypto";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { REFRESH_COOKIE, RENEWED_COOKIE, SESSION_COOKIE } from "@/lib/constants";

const redis = process.env.RENEWAL_TEST_REDIS;
const origin = "http://localhost:3000";
const issuer = "http://localhost:8080";

function request(token: string, marked = false) {
  const cookie = `${REFRESH_COOKIE}=${token}` + (marked ? `; ${RENEWED_COOKIE}=1` : "");
  return new NextRequest(origin + "/api/auth/refresh?returnTo=/account", { headers: { cookie } });
}

function leaving(token: string) {
  return new NextRequest(origin + "/api/auth/logout", { method: "POST", headers: { cookie: `${REFRESH_COOKIE}=${token}` } });
}

let exchanges: number;
let revocations: number;
beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("APP_URL", origin);
  vi.stubEnv("OIDC_ISSUER", issuer);
  vi.stubEnv("RESANA_RENEWAL_REDIS_URL", undefined);
  vi.stubEnv("RESANA_RENEWAL_SECRET", undefined);
  exchanges = 0;
  revocations = 0;
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    if (url.endsWith("/.well-known/openid-configuration")) return Response.json({ token_endpoint: issuer + "/token" });
    if (url.endsWith("/oauth/revoke")) {
      revocations++;
      return new Response(null, { status: 204 });
    }
    if (url !== issuer + "/token" || !init?.signal) throw new Error("Expected a bounded token exchange");
    exchanges++;
    const old = new URLSearchParams(String(init.body)).get("refresh_token");
    return Response.json({ access_token: "access", refresh_token: old + "-new", expires_in: 900 });
  });
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

async function exercise(twoReplicas: boolean) {
  const token = randomUUID();
  const first = await import("./refresh/route");
  if (twoReplicas) vi.resetModules();
  const second = await import("./refresh/route");
  const { POST } = await import("./logout/route");
  const tabs = await Promise.all([first.GET(request(token)), second.GET(request(token))]);
  const late = await second.GET(request(token, true));
  for (const reply of [...tabs, late]) {
    expect(reply.cookies.get(SESSION_COOKIE)?.value).toBe("access");
    expect(reply.cookies.get(REFRESH_COOKIE)?.value).toBe(token + "-new");
    expect(reply.cookies.get(RENEWED_COOKIE)?.value).toBe("1");
  }
  // A second 401 after the reply must not rotate the new cookie again.
  const loop = await first.GET(request(token + "-new", true));
  expect(loop.headers.get("location")).toBe(origin + "/?auth=failed");
  expect(loop.cookies.has(REFRESH_COOKIE)).toBe(false);
  const signedOut = await POST(leaving(token + "-new"));
  expect(signedOut.cookies.get(RENEWED_COOKIE)?.value).toBe("");
  expect(revocations).toBe(1);
  const replay = await first.GET(request(token, true));
  expect(replay.cookies.get(SESSION_COOKIE)?.value).toBeFalsy();
  expect(exchanges).toBe(1);
}

it("shares one exchange across tabs, then invalidates its reply on logout", () => exercise(false));

it.skipIf(!redis)("shares one exchange between separate module instances through the disposable Redis", async () => {
  vi.stubEnv("RESANA_RENEWAL_REDIS_URL", redis);
  vi.stubEnv("RESANA_RENEWAL_SECRET", randomUUID());
  await exercise(true);
});

it("keeps the refresh cookie on a store outage but still revokes on logout", async () => {
  vi.stubEnv("RESANA_RENEWAL_REDIS_URL", "redis://127.0.0.1:1");
  vi.stubEnv("RESANA_RENEWAL_SECRET", randomUUID());
  const { GET } = await import("./refresh/route");
  const { POST } = await import("./logout/route");
  const token = randomUUID();
  const failed = await GET(request(token));
  expect(failed.headers.get("location")).toBe(origin + "/?auth=failed");
  expect(failed.cookies.has(REFRESH_COOKIE)).toBe(false);
  expect(exchanges).toBe(0);
  const signedOut = await POST(leaving(token));
  expect(revocations).toBe(1);
  expect(signedOut.cookies.get(REFRESH_COOKIE)?.value).toBe("");
});
