// @vitest-environment node
import { once } from "node:events";
import { createServer } from "node:http";
import { createTranslator } from "next-intl";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import en from "@/i18n/messages/en.json";
import fa from "@/i18n/messages/fa.json";
import { settle } from "./actions";
import { api } from "./api/client";
import { ApiError, optional, unwrap } from "./api/server";
import { ORG_COOKIE, SESSION_COOKIE } from "./constants";
import { getMe } from "./session";

const ui = vi.hoisted(() => ({
  refresh: vi.fn(),
  cookies: new Map<string, { value: string }>(),
  locale: "en" as "fa" | "en",
}));
vi.mock("next/headers", () => ({ cookies: async () => ui.cookies }));
vi.mock("next/cache", () => ({ refresh: ui.refresh }));
vi.mock("next-intl/server", () => ({
  getLocale: async () => ui.locale,
  getTranslations: async (namespace: string) => createTranslator({
    locale: ui.locale,
    messages: ui.locale === "en" ? en : fa,
    namespace: namespace as never,
  }),
}));

beforeEach(() => {
  ui.cookies.clear();
  ui.refresh.mockClear();
  ui.locale = "en";
  vi.stubEnv("ENVIRONMENT", "development");
  vi.stubEnv("SESSION_SECRET", "test signing key ".repeat(3));
});
afterEach(() => {
  vi.unstubAllEnvs();
});

it("reads the current workspace and locale on each request and distinguishes expiry from downtime", async () => {
  const seen: Array<[string, string, string]> = [];
  let status = 200;
  const server = createServer((request, response) => {
    seen.push([request.url ?? "", String(request.headers["x-resana-org"] ?? ""), request.headers["accept-language"] ?? ""]);
    response.writeHead(status, { "content-type": "application/json" });
    response.end(JSON.stringify({ name: "Reader" }));
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("An HTTP listener is required");
    vi.stubEnv("API_INTERNAL_URL", "http://127.0.0.1:" + address.port);
    expect(await getMe()).toBeNull();
    expect(seen).toHaveLength(0);
    await (await api()).GET("/v1/me");
    ui.cookies.set(SESSION_COOKIE, { value: "test-viewer" });
    ui.cookies.set(ORG_COOKIE, { value: "workspace-a" });
    ui.locale = "fa";
    expect(await getMe()).toMatchObject({ name: "Reader" });
    expect(seen).toEqual([["/v1/me", "", "en"], ["/v1/me", "workspace-a", "fa"]]);
    status = 401;
    expect(await getMe()).toBeNull();
    status = 503;
    await expect(getMe()).rejects.toThrow(/503/);
  } finally {
    server.close();
    server.closeAllConnections();
  }
});

it("distinguishes absent optional records from dependency failures", () => {
  const data = { id: 37 };
  expect(optional({ response: new Response(), data })).toBe(data);
  for (const status of [403, 404]) {
    expect(optional({ response: new Response(null, { status }) })).toBeNull();
  }
  expect(() => unwrap({ response: new Response(null, { status: 401 }) })).toThrow(/NEXT_REDIRECT/);
  expect(() => unwrap({ response: new Response(null, { status: 404 }) })).toThrow(/404/);
  expect(() => unwrap({ response: new Response(null, { status: 500 }) })).toThrow(ApiError);
  const error = { type: "about:blank", status: 409, title: "Revision changed" };
  expect(() => unwrap({ response: new Response(null, { status: 409 }), error })).toThrow("Revision changed");
});

it("refreshes a successful mutation exactly once and prompts sign-in on expiry", async () => {
  const response = new Response(null, { status: 201 });
  const data = { id: "one" };
  expect(await settle({ response, data }, "Saved")).toEqual({ ok: true, message: "Saved", data });
  await expect(settle({ response: new Response(null, { status: 401 }) })).rejects.toThrow(/NEXT_REDIRECT/);
  expect(ui.refresh).toHaveBeenCalledTimes(1);
});

it.each(["en", "fa"] as const)("maps form issues to fields and localizes the summary in %s", async (locale) => {
  ui.locale = locale;
  const labels = (locale === "en" ? en : fa).errors;
  const response = new Response(null, { status: 422 });
  const error = { type: "about:blank", status: 422, invalid_params: [{ name: "body.rules.0.title.1" }, {}] };
  expect(await settle({ response, error })).toMatchObject({
    ok: false, error: { fields: { title: labels.invalidField }, title: labels.invalid },
  });
  const understood = { type: "about:blank", status: 409, code: "SOURCE_NOT_CONNECTED" };
  const conflict = new Response(null, { status: 409 });
  expect(await settle({ response: conflict, error: understood })).toMatchObject({
    ok: false, error: { title: labels.codes.SOURCE_NOT_CONNECTED, code: "SOURCE_NOT_CONNECTED" },
  });
  expect(await settle({ response: conflict, error: "untranslated upstream" })).toMatchObject({
    ok: false, error: { title: labels.genericTitle, detail: labels.genericBody },
  });
  expect(ui.refresh).not.toHaveBeenCalled();
});

it("keeps the form usable when an upstream error has partial field metadata", async () => {
  const response = new Response(null, { status: 422 });
  for (const issues of [null, "invalid", {}, [null, {}, { loc: 1, name: 1 }]]) {
    const error = { type: "about:blank", status: 422, invalid_params: issues };
    expect(await settle({ response, error })).toMatchObject({
      ok: false, error: { title: en.errors.invalid, fields: undefined },
    });
  }
});
