// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

/** The routes that carry files between the browser and the API: who may use them, what they send on, and what they never do. */
const jar = vi.hoisted(() => ({ values: {} as Record<string, string> }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: (name: string) => (jar.values[name] ? { value: jar.values[name] } : undefined), has: (name: string) => name in jar.values }),
}));
vi.mock("next-intl/server", () => ({ getLocale: async () => "fa" }));

const ID = "0b5cf3a2-7d1e-4c58-9a3b-1f2e3d4c5b6a";
const OTHER = "7f1d2c3b-4a59-4687-8d9e-0a1b2c3d4e5f";
const SITE = "https://vitrin.example";
const ESCAPES = ["../me", "..%2fme", "a/b", ".", "..", "x?y", "x#y", ""];

let asked: { url: string; init: RequestInit }[] = [];
function api(status: number, body?: BodyInit | null, headers?: HeadersInit) {
  asked = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string | URL, init: RequestInit = {}) => {
      asked.push({ url: String(url), init });
      return new Response(body ?? null, { status, headers });
    }),
  );
}
function down() {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => {
      throw new TypeError("fetch failed");
    }),
  );
}
const sentAs = () => new Headers(asked.at(-1)?.init.headers).get("authorization");

function upload(to: string, fields: Record<string, string | File>, headers: Record<string, string> = {}) {
  const body = new FormData();
  for (const [name, value] of Object.entries(fields)) body.set(name, value);
  return new NextRequest(`${SITE}${to}`, { method: "POST", body, headers: { host: "vitrin.example", origin: SITE, ...headers } });
}

beforeEach(() => {
  jar.values = { vitrin_session: "person-token" };
  asked = [];
});

const FILE = new File(["%PDF-1.7"], "cv.pdf", { type: "application/pdf" });

describe("a file to read a résumé from", () => {
  const file = FILE;

  it("refuses another site, and a person who is not signed in", async () => {
    api(201);
    const { POST } = await import("./imports/route");
    for (const origin of ["https://evil.example", "null"]) {
      expect((await POST(upload("/api/imports", { kind: "cv_file", file }, { origin }))).status).toBe(403);
    }
    jar.values = {};
    expect((await POST(upload("/api/imports", { kind: "cv_file", file }))).status).toBe(401);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("goes on under its kind, and is read while the person does something else", async () => {
    api(201, JSON.stringify({ id: ID }), { "content-type": "application/json" });
    const { POST } = await import("./imports/route");
    expect(await (await POST(upload("/api/imports", { kind: "cv_file", file }))).json()).toEqual({ id: ID });
    expect(asked[0]?.url).toMatch(/\/v1\/imports$/);
    expect(sentAs()).toBe("Bearer person-token");
    const body = asked[0]?.init.body as FormData;
    expect([body.get("kind"), body.get("background"), (body.get("file") as File).name]).toEqual(["cv_file", "true", "cv.pdf"]);
    await POST(upload("/api/imports", { kind: "text", text: "سارا رضایی" }));
    expect((asked[1]?.init.body as FormData).get("text")).toBe("سارا رضایی");
  });

  it("a Vitrin file is only read, not kept", async () => {
    api(200, "{}");
    const { POST } = await import("./imports/route");
    await POST(upload("/api/imports", { kind: "resume_file", file }));
    expect(asked[0]?.url).toMatch(/\/v1\/resumes\/read$/);
  });

  it("is stopped when its kind is unknown, when it is empty or too large, or when the API is down", async () => {
    api(201);
    const { POST } = await import("./imports/route");
    const status = async (fields: Record<string, string | File>) => (await POST(upload("/api/imports", fields))).status;
    expect(await status({ kind: "other", file })).toBe(422);
    expect(await status({ kind: "cv_file", file: new File([], "empty.pdf") })).toBe(422);
    expect(await status({ kind: "cv_file", file: "text" })).toBe(422);
    expect(await status({ kind: "resume_file", file: new File([new Uint8Array(1024 * 1024 + 1)], "x.vitrin") })).toBe(413);
    expect(fetch).not.toHaveBeenCalled();
    down();
    expect(await status({ kind: "cv_file", file })).toBe(504);
  });
});

describe("a portrait", () => {
  const file = new File(["jpeg"], "me.jpg", { type: "image/jpeg" });

  it("refuses another site, and a person who is not signed in", async () => {
    api(201);
    const { POST } = await import("./photos/route");
    for (const origin of ["https://evil.example", "null"]) {
      expect((await POST(upload("/api/photos", { file }, { origin }))).status).toBe(403);
    }
    jar.values = {};
    expect((await POST(upload("/api/photos", { file }))).status).toBe(401);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("goes on to be drawn anew", async () => {
    api(201, "{}");
    const { POST } = await import("./photos/route");
    expect((await POST(upload("/api/photos", { file }))).status).toBe(201);
    expect(asked[0]?.url).toMatch(/\/v1\/photos$/);
    expect((await POST(upload("/api/photos", { file: new File([], "me.jpg") }))).status).toBe(422);
    expect((await POST(upload("/api/photos", { file: new File([new Uint8Array(8 * 1024 * 1024 + 1)], "me.jpg") }))).status).toBe(413);
    expect(asked).toHaveLength(1);
  });

  it("is seen and deleted only by its owner, from this site", async () => {
    const { GET, DELETE } = await import("./photos/[id]/route");
    const params = (id: string) => ({ params: Promise.resolve({ id }) });
    const ask = (method: string, origin = SITE) => new NextRequest(`${SITE}/api/photos/${ID}`, { method, headers: { host: "vitrin.example", origin } });
    api(200, "jpeg");
    const shown = await GET(ask("GET"), params(ID));
    expect([shown.headers.get("content-type"), shown.headers.get("cache-control")]).toEqual(["image/jpeg", "private, no-store"]);
    api(204);
    expect((await DELETE(ask("DELETE"), params(ID))).status).toBe(204);
    expect(asked[0]).toMatchObject({ url: expect.stringMatching(new RegExp(`/v1/photos/${ID}$`)), init: { method: "DELETE" } });
    api(204);
    expect((await DELETE(ask("DELETE", "https://evil.example"), params(ID))).status).toBe(403);
    for (const id of ESCAPES) {
      expect((await GET(ask("GET"), params(id))).status).toBe(404);
      expect((await DELETE(ask("DELETE"), params(id))).status).toBe(404);
    }
    jar.values = {};
    expect((await GET(ask("GET"), params(ID))).status).toBe(401);
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe("a file behind a share link", () => {
  const get = async (token: string, query = "") => {
    const { GET } = await import("./share/[token]/download/route");
    return GET(new NextRequest(`${SITE}/api/share/x/download${query}`), { params: Promise.resolve({ token }) });
  };
  it("is given without the reader's sign-in, and no search engine keeps it", async () => {
    api(200, "%PDF", { "content-disposition": 'attachment; filename="resume.pdf"' });
    const answer = await get("sara-rezaei", "?lang=en");
    expect(asked[0]?.url).toMatch(/\/v1\/public\/share\/sara-rezaei\/download\?lang=en$/);
    expect(sentAs()).toBeNull();
    expect([answer.headers.get("content-type"), answer.headers.get("cache-control"), answer.headers.get("referrer-policy"), answer.headers.get("x-robots-tag")]).toEqual([
      "application/pdf",
      "no-store",
      "no-referrer",
      "noindex, nofollow",
    ]);
  });
  it("shows the pass of this browser when the link has a password", async () => {
    const { passCookie } = await import("@/lib/share-pass");
    jar.values[passCookie("sara-rezaei")] = "pass-1";
    api(200, "%PDF");
    await get("sara-rezaei");
    expect(new Headers(asked[0]?.init.headers).get("x-share-pass")).toBe("pass-1");
    await get("another-link");
    expect(new Headers(asked[1]?.init.headers).has("x-share-pass")).toBe(false);
  });
  it("passes a refusal on, and takes no other address", async () => {
    api(403);
    expect((await get("sara-rezaei")).status).toBe(403);
    down();
    expect((await get("sara-rezaei")).status).toBe(504);
    api(200);
    for (const token of ESCAPES) expect((await get(token)).status).toBe(404);
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe("the person's own files", () => {
  it("opens an export at the short-lived address Core gave, and nothing else", async () => {
    const { GET } = await import("./open/[...path]/route");
    const open = (path: string) => GET(new Request(SITE), { params: Promise.resolve({ path: path.split("/") }) });
    api(200, JSON.stringify({ url: "https://files.example/signed" }));
    const answer = await open(`exports/${ID}`);
    expect([answer.status, answer.headers.get("location")]).toEqual([303, "https://files.example/signed"]);
    api(410, "{}");
    expect((await open(`exports/${OTHER}`)).status).toBe(410);
    api(200, "{}");
    for (const path of [...ESCAPES, "me/export", `exports/${ID}/handoff`]) expect((await open(path)).status).toBe(404);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("gives a letter as a PDF to its owner", async () => {
    const { GET } = await import("./letters/[id]/route");
    const get = (id: string) => GET(new NextRequest(SITE), { params: Promise.resolve({ id }) });
    api(200, "%PDF");
    const answer = await get(ID);
    expect(answer.headers.get("content-type")).toBe("application/pdf");
    expect(asked[0]?.url).toMatch(new RegExp(`/v1/cover-letters/${ID}/file$`));
    down();
    expect((await get(ID)).status).toBe(504);
    api(200);
    for (const id of ESCAPES) expect((await get(id)).status).toBe(404);
    jar.values = {};
    expect((await get(ID)).status).toBe(404);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("shows the preview in the language of the page", async () => {
    const { GET } = await import("./preview/[id]/route");
    const get = (id: string, query = "") => GET(new NextRequest(`${SITE}/api/preview/x${query}`), { params: Promise.resolve({ id }) });
    api(200, JSON.stringify({ pages: [] }));
    expect(await (await get(ID, "?lang=en")).json()).toEqual({ pages: [] });
    expect(asked[0]?.url).toMatch(new RegExp(`/v1/resumes/${ID}/preview\\?language=en$`));
    expect((await get("../me")).status).toBe(404);
  });
});

describe("counting a visit", () => {
  const visit = async (username: string, agent = "Mozilla/5.0") => {
    const { POST } = await import("./visits/[username]/route");
    return POST(new Request(SITE, { method: "POST", headers: { "user-agent": agent } }), { params: Promise.resolve({ username }) });
  };
  it("says nothing about the visitor", async () => {
    api(200, JSON.stringify({ username: "kaveh" }));
    expect((await visit("sara-rezaei")).status).toBe(204);
    expect(asked[1]?.url).toMatch(/\/v1\/public\/pages\/sara-rezaei\/visits$/);
    expect(sentAs()).toBeNull();
    expect(asked[1]?.init.body).toBeUndefined();
  });
  it("leaves out the owner, robots and other addresses", async () => {
    api(200, JSON.stringify({ username: "sara-rezaei" }));
    await visit("Sara-Rezaei");
    expect(asked).toHaveLength(1);
    api(200, "{}");
    await visit("sara-rezaei", "Googlebot/2.1");
    for (const name of ESCAPES) await visit(name);
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe("everything about the person", () => {
  it("comes as a file, without the workspace", async () => {
    api(200, JSON.stringify({ things: [1] }));
    jar.values.vitrin_org = "org_1";
    const { GET } = await import("./export/route");
    const answer = await GET();
    expect(answer.headers.get("content-disposition")).toContain('filename="vitrin-data.json"');
    expect(answer.headers.get("cache-control")).toBe("no-store");
    expect(await answer.json()).toEqual({ things: [1] });
    expect(new Headers(asked[0]?.init.headers).has("x-resana-org")).toBe(false);
  });

  it("is no file when the API refuses", async () => {
    api(503, "{}");
    const { GET } = await import("./export/route");
    const answer = await GET();
    expect(answer.status).toBe(503);
    expect(answer.headers.get("content-disposition")).toBeNull();
  });
});
