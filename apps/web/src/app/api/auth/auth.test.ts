import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const DISCOVERY = {
  authorization_endpoint: "http://oidc:8080/resana/authorize",
  token_endpoint: "http://oidc:8080/resana/token",
  end_session_endpoint: "http://oidc:8080/resana/endsession",
};

function cookieValue(response: Response, name: string): string | undefined {
  const header = response.headers.getSetCookie().find((c) => c.startsWith(`${name}=`));
  return header?.split(";")[0]?.slice(name.length + 1);
}

describe("Sign in with Resana (BFF)", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv("APP_URL", "http://localhost:3000");
    vi.stubEnv("OIDC_ISSUER", "http://oidc:8080/resana");
    vi.stubEnv("OIDC_PUBLIC_ISSUER", "http://localhost:8080/resana");
    vi.stubEnv("OIDC_CLIENT_ID", "vitrin-web");
    vi.stubEnv("OIDC_CLIENT_SECRET", "secret");
    vi.stubEnv("SESSION_SECRET", "test-session-secret-test-session-secret");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("runs the PKCE flow end to end and sets an httpOnly session", async () => {
    const fetchMock = vi.fn(async (url: string | URL, init?: RequestInit) => {
      if (String(url).endsWith("/.well-known/openid-configuration")) return Response.json(DISCOVERY);
      if (String(url).endsWith("/v1/me")) {
        expect(new Headers(init?.headers).get("authorization")).toBe("Bearer access-123");
        return Response.json({ org_id: "org_first", orgs: [{ id: "org_first" }, { id: "org_demo" }] });
      }
      expect(String(url)).toBe(DISCOVERY.token_endpoint);
      const body = new URLSearchParams(String(init?.body));
      expect(body.get("grant_type")).toBe("authorization_code");
      expect(body.get("code_verifier")).toMatch(/^[\w-]{64}$/);
      expect(body.get("client_secret")).toBe("secret");
      return Response.json({ access_token: "access-123", expires_in: 900 });
    });
    vi.stubGlobal("fetch", fetchMock);
    const { GET: login } = await import("./login/route");
    const { GET: callback } = await import("./callback/route");

    const start = await login(new NextRequest("http://localhost:3000/api/auth/login?returnTo=/sessions/x"));
    const authorize = new URL(start.headers.get("location") ?? "");
    expect(authorize.origin).toBe("http://localhost:8080");
    expect(authorize.searchParams.get("code_challenge_method")).toBe("S256");
    expect(authorize.searchParams.get("redirect_uri")).toBe("http://localhost:3000/api/auth/callback");
    const pending = cookieValue(start, "vitrin_oidc");
    expect(pending).toBeTruthy();

    const state = authorize.searchParams.get("state") ?? "";
    const done = await callback(
      new NextRequest(`http://localhost:3000/api/auth/callback?code=c1&state=${state}`, {
        headers: { cookie: `vitrin_oidc=${pending}; vitrin_org=org_demo` },
      }),
    );
    expect(done.headers.get("location")).toBe("http://localhost:3000/sessions/x");
    expect(cookieValue(done, "vitrin_session")).toBe("access-123");
    expect(cookieValue(done, "vitrin_org")).toBe("org_demo");
    expect(done.headers.getSetCookie().find((c) => c.startsWith("vitrin_session="))).toMatch(/HttpOnly/i);
  });

  it("rejects a callback with a forged state", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json(DISCOVERY)),
    );
    const { GET: callback } = await import("./callback/route");
    const { seal } = await import("@/lib/oidc");
    const pending = await seal({ state: "real", verifier: "v", returnTo: "/sessions" });
    const response = await callback(
      new NextRequest("http://localhost:3000/api/auth/callback?code=c1&state=forged", {
        headers: { cookie: `vitrin_oidc=${pending}` },
      }),
    );
    expect(response.headers.get("location")).toBe("http://localhost:3000/?auth=failed");
  });

  it("fails closed when the token exchange fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string | URL) =>
        String(url).includes("well-known") ? Response.json(DISCOVERY) : new Response("no", { status: 400 }),
      ),
    );
    const { GET: callback } = await import("./callback/route");
    const { seal } = await import("@/lib/oidc");
    const pending = await seal({ state: "s", verifier: "v", returnTo: "/sessions" });
    const response = await callback(
      new NextRequest("http://localhost:3000/api/auth/callback?code=c1&state=s", {
        headers: { cookie: `vitrin_oidc=${pending}` },
      }),
    );
    expect(response.headers.get("location")).toBe("http://localhost:3000/?auth=failed");
  });

  const leaving = () => new NextRequest("http://localhost:3000/api/auth/logout", { method: "POST", headers: { cookie: "vitrin_session=a; vitrin_refresh=still-good" } });

  it("signs out through the identity provider and ends the renewal of the session", async () => {
    const fetchMock = vi.fn(async (_url: string | URL, _init?: RequestInit) => Response.json(DISCOVERY));
    vi.stubGlobal("fetch", fetchMock);
    const { POST: logout } = await import("./logout/route");
    const response = await logout(leaving());
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toContain("http://localhost:8080/resana/endsession");
    expect(cookieValue(response, "vitrin_session")).toBe("");
    // the browser forgets it only when the path is the one it was set with
    expect(response.headers.getSetCookie().find((c) => c.startsWith("vitrin_refresh="))).toMatch(/^vitrin_refresh=;.*Path=\/api\/auth/);
    const [url, init] = fetchMock.mock.calls.find(([to]) => String(to).endsWith("/oauth/revoke")) ?? [];
    expect(url).toBe("http://oidc:8080/resana/oauth/revoke");
    expect(Object.fromEntries(new URLSearchParams(String(init?.body)))).toEqual({ token: "still-good", token_type_hint: "refresh_token", client_id: "vitrin-web" });
  });

  it("still signs out here when Core is down", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("fetch failed");
      }),
    );
    const { POST: logout } = await import("./logout/route");
    const response = await logout(leaving());
    expect(response.headers.get("location")).toBe("http://localhost:3000/");
    expect(cookieValue(response, "vitrin_session")).toBe("");
    expect(cookieValue(response, "vitrin_refresh")).toBe("");
  });

  it("says so when Core does not answer, and asks Core again the next time", async () => {
    const fetchMock = vi.fn(async () => Response.json(DISCOVERY));
    fetchMock.mockRejectedValueOnce(new TypeError("fetch failed"));
    vi.stubGlobal("fetch", fetchMock);
    const { GET: login } = await import("./login/route");
    const down = await login(new NextRequest("http://localhost:3000/api/auth/login?returnTo=/en/account"));
    expect(down.headers.get("location")).toBe("http://localhost:3000/en?auth=failed");
    const up = await login(new NextRequest("http://localhost:3000/api/auth/login?returnTo=/account"));
    expect(up.headers.get("location")).toContain("http://localhost:8080/resana/authorize");
  });

  it("signs in when there is nothing to renew, and carries on where the person was when there is", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string | URL) =>
        String(url).includes("well-known") ? Response.json(DISCOVERY) : Response.json({ access_token: "new-access", refresh_token: "new-refresh", expires_in: 900 }),
      ),
    );
    const { GET: refresh } = await import("./refresh/route");
    const to = "http://localhost:3000/api/auth/refresh?returnTo=/account";
    expect((await refresh(new NextRequest(to))).headers.get("location")).toBe("http://localhost:3000/api/auth/login?returnTo=%2Faccount");
    const renewed = await refresh(new NextRequest(to, { headers: { cookie: "vitrin_refresh=still-good" } }));
    expect(renewed.headers.get("location")).toBe("http://localhost:3000/account");
    expect([cookieValue(renewed, "vitrin_session"), cookieValue(renewed, "vitrin_refresh")]).toEqual(["new-access", "new-refresh"]);
  });

  it.each([
    ["does not answer", undefined, false],
    ["is failing", 503, false],
    ["refuses the token", 400, true],
  ])("keeps the person signed in unless Core refuses the token: Core %s", async (_, status, forgotten) => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string | URL) => {
        if (String(url).includes("well-known")) return Response.json(DISCOVERY);
        if (!status) throw new TypeError("fetch failed");
        return new Response("no", { status });
      }),
    );
    const { GET: refresh } = await import("./refresh/route");
    const response = await refresh(
      new NextRequest("http://localhost:3000/api/auth/refresh?returnTo=/account", {
        headers: { cookie: `vitrin_refresh=still-good` },
      }),
    );
    expect(response.headers.get("location")).toBe(
      forgotten ? "http://localhost:3000/api/auth/login?returnTo=%2Faccount" : "http://localhost:3000/?auth=failed",
    );
    expect(cookieValue(response, "vitrin_refresh")).toBe(forgotten ? "" : undefined);
  });
});

describe("where a person goes after signing in", () => {
  it.each(["/\t/evil.example", "/\n//evil.example", "//evil.example", "/\\evil.example", "https://evil.example", "//[", ""])(
    "never leaves this site for %j",
    async (value) => {
      const { safeReturnTo } = await import("@/lib/oidc");
      expect(new URL(safeReturnTo(value), "http://localhost:3000").origin).toBe("http://localhost:3000");
    },
  );

  it("keeps a page of this site with its search", async () => {
    const { safeReturnTo } = await import("@/lib/oidc");
    expect(safeReturnTo("/en/account?tab=data")).toBe("/en/account?tab=data");
  });
});

describe("small route handlers", () => {
  it("reports health", async () => {
    const { GET } = await import("../healthz/route");
    expect(await GET().json()).toEqual({ status: "ok" });
  });

  it("accepts valid web vitals and ignores junk", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const { POST } = await import("../vitals/route");
    const ok = await POST(
      new Request("http://x/api/vitals", {
        method: "POST",
        body: JSON.stringify({ name: "LCP", value: 1200, route: "/" }),
      }),
    );
    expect(ok.status).toBe(204);
    expect(log).toHaveBeenCalledOnce();
    await POST(new Request("http://x/api/vitals", { method: "POST", body: "nope" }));
    expect(log).toHaveBeenCalledOnce();
    log.mockRestore();
  });
});
