import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

let token: string | undefined = "token-1";
let chosen: string | undefined;
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => {
      if (name === "vitrin_session" && token) return { value: token };
      if (name === "vitrin_org" && chosen) return { value: chosen };
      return undefined;
    },
  }),
}));
let selected: string | null;
let lookupFailed: boolean;
vi.mock("@/lib/session", () => ({
  getMe: async () => {
    if (lookupFailed) throw new Error("Unavailable");
    return selected ? { org_id: selected, orgs: [{ id: "org_1" }, { id: "org_7" }] } : null;
  },
}));

import { GET, POST } from "./route";

const SITE = "https://app.example.com";

function call(method: "GET" | "POST", path: string, init: { body?: string; headers?: Record<string, string> } = {}) {
  const request = new NextRequest(`${SITE}/api/copilot/${path}`, {
    method,
    headers: {
      host: "app.example.com",
      ...(method === "POST" ? { origin: SITE, "content-type": "application/json" } : {}),
      ...init.headers,
    },
    ...(init.body === undefined ? {} : { body: init.body }),
  });
  return (method === "GET" ? GET : POST)(request, { params: Promise.resolve({ path: path.split("/") }) });
}

describe("/api/copilot/*", () => {
  let fetcher: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    token = "token-1";
    chosen = undefined;
    selected = "org_1";
    lookupFailed = false;
    vi.stubEnv("RESANA_COPILOT_URL", "https://core.example.com/copilot");
    vi.stubEnv("OIDC_ISSUER", "https://core.example.com");
    fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ id: "cop_1", status: "running" }), {
        status: 202,
        headers: { "Content-Type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetcher);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("starts a run on Core as the signed-in person, in their organisation", async () => {
    const response = await call("POST", "runs", {
      body: JSON.stringify({ goal: "Who starts next week?", locale: "en" }),
    });
    expect(response.status).toBe(202);
    expect(await response.json()).toEqual({ id: "cop_1", status: "running" });
    expect(response.headers.get("cache-control")).toBe("no-store");
    const [url, init] = fetcher.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://core.example.com/platform/v1/copilot/runs");
    expect(init.method).toBe("POST");
    expect(init.headers).toMatchObject({
      Authorization: "Bearer token-1",
      "X-Resana-Org": "org_1",
      "Content-Type": "application/json",
    });
    expect(init.body).toBe(JSON.stringify({ goal: "Who starts next week?", locale: "en" }));
  });

  it("uses the organisation chosen in this browser when there is one", async () => {
    chosen = "org_7";
    selected = chosen;
    await call("POST", "assist", { body: "{}" });
    expect((fetcher.mock.calls[0] as [string, RequestInit])[1].headers).toMatchObject({ "X-Resana-Org": "org_7" });
  });

  it("reads a run, records a decision, and reaches the two AI routes", async () => {
    await call("GET", "runs/cop_06GXB8BSSHVE717RKC6M84CS6G");
    await call("POST", "runs/cop_1/decisions", { body: "{}" });
    await call("POST", "assist", { body: "{}" });
    await call("POST", "classify", { body: "{}" });
    expect(fetcher.mock.calls.map(([url]) => url)).toEqual([
      "https://core.example.com/platform/v1/copilot/runs/cop_06GXB8BSSHVE717RKC6M84CS6G",
      "https://core.example.com/platform/v1/copilot/runs/cop_1/decisions",
      "https://core.example.com/platform/v1/ai/assist",
      "https://core.example.com/platform/v1/ai/classify",
    ]);
  });

  it("keeps a decoded route value within a single segment", async () => {
    const request = new NextRequest(`${SITE}/api/copilot/runs/cop_1`);
    const response = await GET(request, { params: Promise.resolve({ path: ["runs/cop_1"] }) });
    expect(response.status).toBe(404);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("does not switch to a different workspace when a browser selection expires", async () => {
    chosen = "org_retired";
    expect((await call("POST", "runs", { body: "{}" })).status).toBe(403);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("requires a current membership for the selected workspace", async () => {
    selected = "org_retired";
    expect((await call("GET", "runs/cop_1")).status).toBe(403);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("distinguishes an expired session from unavailable membership data", async () => {
    selected = null;
    expect((await call("GET", "runs/cop_1")).status).toBe(401);
    lookupFailed = true;
    expect((await call("GET", "runs/cop_1")).status).toBe(503);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("counts the encoded bytes of Persian text and accepts JSON with a charset", async () => {
    const request = { body: JSON.stringify({ message: "ک".repeat(21_000) }) };
    expect((await call("POST", "assist", request)).status).toBe(413);
    expect((await call("POST", "assist", { body: "{}", headers: { "content-type": "application/jsonp" } })).status).toBe(415);
    expect(fetcher).not.toHaveBeenCalled();
    expect((await call("POST", "assist", {
      body: "{}", headers: { "content-type": "application/json; charset=utf-8" },
    })).status).toBe(202);
    expect(fetcher.mock.calls[0]?.[1]).toMatchObject({ redirect: "error" });
  });

  it("lets nothing else through", async () => {
    for (const [method, path] of [
      ["GET", "runs"],
      ["GET", "assist"],
      ["POST", "settings"],
      ["GET", "runs/cop_1/decisions"],
      ["POST", "runs/..%2F..%2Fsettings/decisions"],
      ["GET", "automations"],
    ] as const) {
      expect((await call(method, path, method === "POST" ? { body: "{}" } : {})).status).toBe(404);
    }
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("refuses a request that another site sent", async () => {
    const response = await call("POST", "runs", { body: "{}", headers: { origin: "https://evil.example.net" } });
    expect(response.status).toBe(403);
    expect(response.headers.get("content-type")).toBe("application/problem+json");
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("asks for a session, for JSON, and for a body of a sane size", async () => {
    expect((await call("POST", "assist", { body: "x=1", headers: { "content-type": "text/plain" } })).status).toBe(415);
    expect((await call("POST", "assist", { body: JSON.stringify({ pad: "x".repeat(41_000) }) })).status).toBe(413);
    token = undefined;
    expect((await call("POST", "assist", { body: "{}" })).status).toBe(401);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("is not there at all when the product runs without the stack", async () => {
    vi.stubEnv("RESANA_COPILOT_URL", "");
    expect((await call("POST", "runs", { body: "{}" })).status).toBe(404);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("answers 504 when Core does not", async () => {
    fetcher.mockRejectedValue(new DOMException("timed out", "TimeoutError"));
    const response = await call("POST", "assist", { body: "{}" });
    expect(response.status).toBe(504);
    expect((await response.json()).title).toBe("Resana Core did not answer in time");
  });
});
