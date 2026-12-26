import { afterEach, beforeEach, expect, it, vi } from "vitest";

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("ENVIRONMENT", "development");
  vi.stubEnv("SESSION_SECRET", "x".repeat(40));
  vi.stubEnv("OIDC_PUBLIC_ISSUER", undefined);
});

afterEach(() => vi.unstubAllEnvs());

it("uses the same issuer as the host development Core when no override is set", async () => {
  vi.stubEnv("OIDC_ISSUER", undefined);
  const { env } = await import("./env");
  expect(env().OIDC_ISSUER).toBe("http://localhost:8080");
});

it("keeps internal discovery and browser addresses distinct when configured", async () => {
  vi.stubEnv("OIDC_ISSUER", "http://core:8080");
  vi.stubEnv("OIDC_PUBLIC_ISSUER", "https://login.example.org");
  const { env } = await import("./env");
  expect(env().OIDC_ISSUER).toBe("http://core:8080");
  expect(env().OIDC_PUBLIC_ISSUER).toBe("https://login.example.org");
});
