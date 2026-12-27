import { expect, it } from "vitest";
import { unfit } from "./production";

const good = {
  ENVIRONMENT: "production",
  APP_URL: "https://vitrin.example.test",
  OIDC_ISSUER: "http://core:8000",
  OIDC_PUBLIC_ISSUER: "https://core.example.test",
  API_INTERNAL_URL: "http://vitrin-api:9320",
  SESSION_SECRET: "x".repeat(40),
};

it("names each setting that is not fit for production", () => {
  expect(unfit(good)).toEqual([]);
  expect(unfit({ ...good, OIDC_ISSUER: "https://core.example.test", OIDC_PUBLIC_ISSUER: undefined })).toEqual([]);
  expect(unfit({ ...good, APP_URL: "http://localhost:3320" })).toEqual(["APP_URL"]);
  expect(unfit({ ...good, OIDC_PUBLIC_ISSUER: "http://localhost:8080" })).toEqual(["OIDC_PUBLIC_ISSUER"]);
  expect(unfit({ ...good, SESSION_SECRET: "dev-only-session-secret-change-me-000000" })).toEqual(["SESSION_SECRET"]);
  expect(unfit({ ENVIRONMENT: "production" })).toEqual(["APP_URL", "OIDC_ISSUER", "OIDC_PUBLIC_ISSUER", "API_INTERNAL_URL", "SESSION_SECRET"]);
  expect(unfit({})).toEqual([]);
});
