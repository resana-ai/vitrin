// @vitest-environment node
import { NextRequest } from "next/server";
import { expect, it, vi } from "vitest";
import proxy from "./proxy";

vi.mock("next-intl/middleware", () => ({ default: () => () => new Response(null, { status: 200 }) }));

const at = (path: string, cookie = "") => proxy(new NextRequest(`https://vitrin.example${path}`, { headers: { cookie } }));

it.each(["/resumes", "/fa/account", "/en/tailor/x", "/console"])("%s asks who is there first, and leads back", (path) => {
  const response = at(`${path}?tab=1`);
  expect(response.status).toBe(307);
  const target = new URL(response.headers.get("location") ?? "");
  // this route renews the session with the refresh token, which a page never gets to see, or goes on to the sign-in
  expect([target.origin, target.pathname, target.searchParams.get("returnTo")]).toEqual(["https://vitrin.example", "/api/auth/refresh", `${path}?tab=1`]);
  expect(at(path, "vitrin_session=token").status).toBe(200);
});

it.each(["/", "/en", "/p/sara-rezaei", "/r/sara-rezaei", "/pages"])("%s is open to everybody", (path) => {
  expect(at(path).status).toBe(200);
});
