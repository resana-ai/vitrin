// @vitest-environment node
import { once } from "node:events";
import { createServer } from "node:http";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("ENVIRONMENT", "development");
  vi.stubEnv("SESSION_SECRET", "test signing key ".repeat(3));
  vi.stubEnv("APP_URL", "https://vitrin.example.org");
  vi.stubEnv("OIDC_ISSUER", "http://core:8080");
  vi.stubEnv("OIDC_PUBLIC_ISSUER", undefined);
});
afterEach(() => {
  vi.unstubAllEnvs();
});

it("retries failed discovery and shares the available issuer document", async () => {
  let ready = false;
  const paths: string[] = [];
  const server = createServer((request, response) => {
    paths.push(request.url ?? "");
    response.writeHead(ready ? 200 : 503, { "content-type": "application/json" });
    response.end(JSON.stringify({ authorization_endpoint: "/authorize", token_endpoint: "/token" }));
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("An HTTP listener is required");
    vi.stubEnv("OIDC_ISSUER", "http://127.0.0.1:" + address.port);
    const { discover } = await import("./oidc");
    await expect(discover()).rejects.toThrow("503");
    ready = true;
    const pair = await Promise.all([discover(), discover()]);
    expect(pair[0]).toEqual({ authorization_endpoint: "/authorize", token_endpoint: "/token" });
    expect(pair[0]).toBe(pair[1]);
    expect(paths).toEqual(Array(2).fill("/.well-known/openid-configuration"));
  } finally {
    server.close();
    server.closeAllConnections();
  }
});

it("keeps the callback path, query and provider origin during sign-in", async () => {
  const internal = "http://core:8080/auth?lang=en&client=vitrin";
  expect((await import("./oidc")).publicUrl(internal)).toBe(internal);
  vi.resetModules();
  vi.stubEnv("OIDC_PUBLIC_ISSUER", "https://login.example.org");
  const { publicUrl } = await import("./oidc");
  expect(publicUrl(internal)).toBe("https://login.example.org/auth?lang=en&client=vitrin");
  expect(publicUrl("https://provider.example.org/end")).toBe("https://provider.example.org/end");
});

it("preserves the signed-in person's page and locale on return or failure", async () => {
  const { safeReturnTo, signInFailed } = await import("./oidc");
  const page = "/en/resumes?view=mine";
  expect(safeReturnTo(page)).toBe(page);
  expect(safeReturnTo(null)).toBe("/resumes");
  expect(safeReturnTo("relative")).toBe("/resumes");
  expect(signInFailed(page).href).toBe("https://vitrin.example.org/en?auth=failed");
  expect(signInFailed().href).toBe("https://vitrin.example.org/?auth=failed");
});

it("round-trips the localized sign-in state with Web Crypto", async () => {
  const { randomToken, pkceChallenge, seal, unseal } = await import("./oidc");
  const state = { returnTo: "/en/resumes?filter=جدید", state: randomToken(), verifier: randomToken(40) };
  expect(state.state).toMatch(/^[a-zA-Z0-9_-]{43}$/);
  expect(await pkceChallenge(state.verifier)).toMatch(/^[a-zA-Z0-9_-]{43}$/);
  expect(await unseal(await seal(state))).toEqual(state);
  expect(await unseal(undefined)).toBeNull();
  expect(await unseal("incomplete")).toBeNull();
});
