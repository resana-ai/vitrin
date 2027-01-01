import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { differences } from "@/test/contract";
import { MESSAGES, translator } from "@/test/intl";
import type { ActionResult } from "./action-result";
import * as actions from "./mutations";

/**
 * Every form action with the real reading of forms, the real call and the real error texts. Only Next's own request
 * functions and the network are replaced. What is sent is compared with the API's description too.
 */
const next = vi.hoisted(() => ({ locale: "fa" as "fa" | "en", refresh: vi.fn(), set: vi.fn(), drop: vi.fn(), me: { org_id: "org_1", orgs: [{ id: "org_1" }, { id: "org_2" }] } }));
class Left extends Error {}

vi.mock("next/cache", () => ({ refresh: next.refresh }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: (name: string) => ({ value: name.includes("org") ? "org_old" : "person-token" }), set: next.set, delete: next.drop }),
}));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Left(to);
  },
}));
vi.mock("next-intl/server", () => ({ getLocale: async () => next.locale, getTranslations: async (name: string) => translator(name, next.locale) }));
vi.mock("@/i18n/navigation", () => ({ getPathname: ({ href, locale }: { href: string; locale: string }) => (locale === "fa" ? href : `/${locale}${href}`) }));
vi.mock("./session", () => ({ getMe: async () => next.me }));

const ID = "0b5cf3a2-7d1e-4c58-9a3b-1f2e3d4c5b6a";
const OTHER = "7f1d2c3b-4a59-4687-8d9e-0a1b2c3d4e5f";

/** What a form holds, or the arguments of an action that is called without a form. */
type Fields = Record<string, string | string[]> | unknown[];
function form(fields: Fields): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields as Record<string, string | string[]>)) for (const one of [value].flat()) data.append(name, one);
  return data;
}

interface Sent {
  method: string;
  path: string;
  query: string;
  body: unknown;
  headers: Record<string, string>;
}
let sent: Sent[] = [];
/** Answers each request with what stands for "METHOD path", or with `rest`. */
function answers(known: Record<string, [status: number, body?: unknown]>, rest: [status: number, body?: unknown] = [200, {}]) {
  sent = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: URL, init: RequestInit) => {
      const method = init.method ?? "";
      const body = init.body === undefined ? undefined : (JSON.parse(String(init.body)) as unknown);
      sent.push({ method, path: url.pathname, query: url.search, body, headers: init.headers as Record<string, string> });
      const [status, said] = known[`${method} ${url.pathname}`] ?? rest;
      return new Response(status === 204 ? null : typeof said === "string" ? said : JSON.stringify(said ?? {}), { status });
    }),
  );
}
const answer = (status: number, body?: unknown) => answers({}, [status, body]);
const problem = (status: number, code: string, invalid_params?: { name: string }[]) =>
  answer(status, { type: "about:blank", title: "internal words", status, code, invalid_params });

beforeEach(() => {
  sent = [];
  next.locale = "fa";
  next.refresh.mockClear();
  next.set.mockClear();
  next.drop.mockClear();
});

type Name = keyof typeof actions;
type Case = [name: Name, fields: Fields, method: string, path: string, body?: unknown, options?: { anonymous?: boolean; personal?: boolean }];
const VISITOR = { anonymous: true };
const RESUME = `/v1/resumes/${ID}`;
const HAVE = { id: ID, version: 4, current_version: { content: { certificates: [{ name: { fa: "گواهی پیشین" }, url: "https://quera.org/old" }] } } };

const run = (name: Name, fields: Fields = {}) =>
  (actions[name] as (...given: unknown[]) => Promise<ActionResult>)(...(Array.isArray(fields) ? fields : [form(fields)]));

const LINK = { resume_id: ID, mode: "fixed_version", days: "30", allow_download: "on", show_contacts: "on", purpose: "شرکت آبان", slug: "Sara-Rezaei", password: "رمز عبور ۱" };
const CASES: Case[] = [
  // what reaches another person or can be read by others
  ["sendMail", { id: OTHER, version_id: ID, to: "hr@company.example", subject: "رزومه", message: "با سلام", language: "fa", allow_download: "on" }, "POST", "/v1/sendings",
    { id: OTHER, version_id: ID, to: "hr@company.example", subject: "رزومه", message: "با سلام", language: "fa", allow_download: true }],
  ["shareResume", LINK, "POST", "/v1/share-links",
    { resume_id: ID, mode: "fixed_version", expires_in_days: 30, allow_download: true, show_contacts: true, allow_comments: false, card: false, purpose: "شرکت آبان", slug: "sara-rezaei", password: "رمز عبور ۱" }],
  ["changeLink", { id: ID, allow_comments: "on" }, "PATCH", `/v1/share-links/${ID}`, { allow_download: false, show_contacts: false, allow_comments: true, card: false }],
  ["revokeLink", { id: ID }, "DELETE", `/v1/share-links/${ID}`],
  ["publishPage", { visibility: "public", indexable: "on" }, "POST", "/v1/pages/publish", { publish: true, visibility: "public", indexable: true }],
  ["unpublishPage", [], "POST", "/v1/pages/publish", { publish: false }],
  ["showBadges", { visible: [ID, OTHER], previously_shown: [ID], badge: [OTHER] }, "PATCH", "/v1/pages/badges", { visible: [ID, OTHER], previously_shown: [ID], shown: [OTHER] }],
  ["savePage", { username: "Sara-Rezaei", theme: "night", contact_enabled: "on", resume_id: ID }, "PUT", "/v1/pages", { username: "sara-rezaei", theme: "night", contact_enabled: true, resume_id: ID }],
  ["handOver", { id: ID }, "POST", `/v1/exports/${ID}/handoff`, { product: "jooya" }],
  ["askSupport", { email: "sara@mail.example", category: "export", subject: "خروجی", message: "فایل ساخته نشد" }, "POST", "/v1/support/tickets",
    { email: "sara@mail.example", category: "export", subject: "خروجی", message: "فایل ساخته نشد" }],
  ["answerTicket", { id: ID, answer: "دوباره ساخته شد" }, "POST", `/v1/ops/tickets/${ID}/answer`, { answer: "دوباره ساخته شد" }],
  ["suspendPage", { page_id: ID, reason: "جعل هویت" }, "POST", `/v1/ops/pages/${ID}/suspend`, { reason: "جعل هویت" }],
  ["restorePage", { page_id: ID }, "POST", `/v1/ops/pages/${ID}/restore`],
  ["closeReport", { id: ID }, "POST", `/v1/ops/reports/${ID}/close`],
  // visitors, who are never signed in
  ["contactOwner", { username: "sara-rezaei", sender_name: "کاوه مرادی", sender_contact: "kaveh@mail.example", message: "فرصت همکاری", challenge: "c", nonce: "7" }, "POST", "/v1/public/pages/sara-rezaei/contact",
    { sender_name: "کاوه مرادی", sender_contact: "kaveh@mail.example", message: "فرصت همکاری", challenge_token: "c", nonce: 7 }, VISITOR],
  ["contactChallenge", { username: "sara-rezaei" }, "POST", "/v1/public/pages/sara-rezaei/challenge", undefined, VISITOR],
  ["reportPage", { username: "sara-rezaei", reason: "privacy", details: "شمارهٔ من" }, "POST", "/v1/public/pages/sara-rezaei/reports", { reason: "privacy", details: "شمارهٔ من" }, VISITOR],
  ["commentChallenge", { token: "sara-rezaei" }, "GET", "/v1/public/share/sara-rezaei/challenge", undefined, VISITOR],
  ["leaveComment", { token: "sara-rezaei", author: "کاوه مرادی", text: "بند دوم روشن‌تر شود", proposal: "x", challenge: "c", nonce: "7" }, "POST", "/v1/public/share/sara-rezaei/comments",
    { author: "کاوه مرادی", text: "بند دوم روشن‌تر شود", language: "fa", challenge_token: "c", nonce: 7 }, VISITOR],
  // what deletes
  ["deleteMyData", [], "DELETE", "/v1/me/data", undefined, { personal: true }],
  ["deleteResume", { id: ID }, "DELETE", RESUME],
  ["restoreResume", { id: ID }, "POST", `${RESUME}/undelete`],
  ["deleteLetter", { id: ID }, "DELETE", `/v1/cover-letters/${ID}`],
  ["deleteFact", { id: ID }, "DELETE", `/v1/facts/${ID}`],
  ["deleteTerm", { id: ID }, "DELETE", `/v1/glossary/${ID}`],
  ["discardImport", { id: ID }, "DELETE", `/v1/imports/${ID}`],
  ["putAwayMilestone", { id: ID }, "DELETE", `/v1/milestones/${ID}`],
  ["forgetTask", { id: ID }, "DELETE", `/v1/ai/tasks/${ID}`],
  ["cancelTask", { id: ID }, "POST", `/v1/ai/tasks/${ID}/cancel`],
  // what saves
  ["createResume", { title: "رزومهٔ محصول" }, "POST", "/v1/resumes", { title: "رزومهٔ محصول" }],
  ["saveDraft", ["رزومهٔ محصول", { skills: [] }], "POST", "/v1/resumes", { title: "رزومهٔ محصول", content: { skills: [] } }],
  ["duplicateResume", { id: ID, title: "رزومهٔ محصول" }, "POST", `${RESUME}/duplicate`, { title: "کپی رزومهٔ محصول" }],
  ["renameResume", { id: ID, title: "رزومهٔ تازه" }, "PUT", `${RESUME}/title`, { title: "رزومهٔ تازه" }],
  ["takeFromBase", { id: ID, base_version_id: OTHER, take: ["/summary"] }, "POST", `${RESUME}/base`, { base_version_id: OTHER, take: ["/summary"], leave_rest: false }],
  ["putStepAway", { key: "export" }, "POST", "/v1/next-steps/put-away", { key: "export" }],
  ["answerQuestion", ["۲۰ درصد کمتر"], "POST", "/v1/facts", { type: "metric", payload: { text: "۲۰ درصد کمتر" }, provenance: "user_answer" }],
  ["addFact", { type: "employment", title: "مهندس نرم‌افزار", company: "شرکت آبان", start_date: "۱۴۰۲/۰۳" }, "POST", "/v1/facts",
    { type: "employment", payload: { title: "مهندس نرم‌افزار", company: "شرکت آبان", start_date: "1402/03" } }],
  ["changeFact", { id: ID, type: "skill", name: "پایتون", payload: '{"name":"python","level":"high"}' }, "PATCH", `/v1/facts/${ID}`, { payload: { level: "high", name: "پایتون" } }],
  ["confirmFact", { id: ID }, "POST", `/v1/facts/${ID}/confirm`],
  ["rejectFact", { id: ID }, "POST", `/v1/facts/${ID}/reject`],
  ["addMilestone", { id: ID }, "POST", `/v1/milestones/${ID}/facts`],
  ["confirmSkills", { id: ID, skill: ["پایتون"] }, "POST", `/v1/tailorings/${ID}/confirm-skills`, { skills: ["پایتون"] }],
  ["addTerm", { kind: "company", fa: "شرکت آبان", en: "Aban Co." }, "POST", "/v1/glossary", { kind: "company", fa: "شرکت آبان", en: "Aban Co." }],
  ["applyImport", { id: ID, fact_id: [ID, OTHER], make_resume: "on", title: "از لینکدین" }, "POST", `/v1/imports/${ID}/apply`, { fact_ids: [ID, OTHER], create_resume_title: "از لینکدین" }],
  ["retryImport", { id: ID }, "POST", `/v1/imports/${ID}/retry`],
  ["saveLetter", { id: ID, content: "متن نامه" }, "PUT", `/v1/cover-letters/${ID}`, { content: "متن نامه" }],
  ["decide", [ID, "accepted"], "POST", `/v1/suggestions/${ID}/decision`, { decision: "accepted" }],
  ["rejectSuggestion", { id: ID }, "POST", `/v1/suggestions/${ID}/decision`, { decision: "rejected" }],
  ["acceptComment", { id: ID }, "POST", `/v1/share-comments/${ID}/accept`],
  ["closeComment", { id: ID }, "POST", `/v1/share-comments/${ID}/close`],
  ["markMessage", { id: ID, status: "archived" }, "PATCH", `/v1/pages/messages/${ID}`, { status: "archived" }],
  // what writes or makes something for the person to read first
  ["analyzeResume", [ID], "POST", "/v1/ai/analyze", { resume_id: ID }],
  ["rewriteLine", [ID, "/experience/0/bullets/0", "گزارش‌ها را ساختم"], "POST", "/v1/ai/rewrite", { bullet_text: "گزارش‌ها را ساختم", resume_id: ID, path: "/experience/0/bullets/0" }],
  ["translateText", ["گزارش", "en"], "POST", "/v1/ai/translate", { text: "گزارش", source_lang: "fa", target_lang: "en" }],
  ["draftFromStory", { _idem: OTHER, user_story: "سه سال در شرکت آبان کار کردم", language: "fa" }, "POST", "/v1/ai/tasks/story", { id: OTHER, user_story: "سه سال در شرکت آبان کار کردم", language: "fa" }],
  ["startAgain", { id: ID, without_model: "1" }, "POST", `/v1/ai/tasks/${ID}/again`, { without_model: true }],
  ["tailorResume", { master_id: ID, job_text: "کارشناس داده برای تحلیل گزارش‌های فروش در تهران", company: "شرکت آبان", language: "fa" }, "POST", "/v1/ai/tailor", { master_id: ID, job_text: "کارشناس داده برای تحلیل گزارش‌های فروش در تهران", company: "شرکت آبان", language: "fa", mode: "conservative" }],
  ["writeLetter", { _idem: OTHER, about: `tailoring:${ID}`, language: "en", tone: "friendly", length: "short" }, "POST", "/v1/ai/tasks/letter", { id: OTHER, tailoring_id: ID, language: "en", tone: "friendly", length: "short" }],
  ["makeExport", { resume_id: ID, format: "pdf", language: "en" }, "POST", "/v1/exports", { resume_id: ID, format: "pdf", language: "en" }],
  ["fitResume", [ID, "fa"], "POST", `${RESUME}/fit`],
];
/** These read first, save in several steps or keep a cookie; each has its own tests below. */
const OWN: Name[] = ["findResumes", "saveResume", "restoreVersion", "keepStory", "writeByHand", "acceptSuggestion", "addBadge", "unlockLink", "chooseWorkspace", "draftMail"];

it("reviews the exact résumé revision and submits only its version ID", async () => {
  const fields = { resume_id: ID, to: "hr@company.example", message: "Hello", language: "en", password: "separately" };
  answers({
    [`GET ${RESUME}`]: [200, { title: "Backend", current_version: { id: OTHER, version_no: 4, content: { note: "hidden" } } }],
    "POST /v1/sendings/draft": [200, { body: "Hello, link" }],
  });
  const review = await actions.draftMail(form(fields));
  expect(review).toEqual({ ok: true, data: { body: "Hello, link", versionId: OTHER, title: "Backend", versionNo: 4 } });
  expect(sent[1]?.body).toEqual({ message: fields.message, language: fields.language, password: fields.password });
  expect(differences("POST", "/v1/sendings/draft", sent[1]?.body)).toEqual([]);
  await run("sendMail", { ...fields, id: ID, version_id: OTHER });
  expect(sent[2]?.body).toMatchObject({ version_id: OTHER });
  expect(sent[2]?.body).not.toHaveProperty("resume_id");
});

it.each(["fa", "en"] as const)("never approves an unresolved résumé version (%s)", async (locale) => {
  next.locale = locale;
  answer(200, { title: "Old" });
  expect(await run("draftMail", { resume_id: ID })).toMatchObject({ ok: false, error: { title: MESSAGES[locale].mail.versionUnavailable } });
  await expect(run("sendMail", { id: ID, resume_id: ID })).rejects.toThrow("Invalid version_id");
  expect(sent).toHaveLength(1);
  problem(403, "MAIL_DISABLED");
  expect(await run("sendMail", { id: ID, version_id: OTHER })).toMatchObject({ ok: false, error: { title: MESSAGES[locale].errors.codes.MAIL_DISABLED } });
});

it("tests every action there is", () => {
  expect([...CASES.map(([name]) => name), ...OWN].sort()).toEqual(Object.keys(actions).sort());
});

it("retries the exact exported revision, even after the résumé has been edited", async () => {
  answer(200, {});
  const fields = { version_id: ID, format: "docx", language: "fa" };
  await run("makeExport", fields);
  expect(sent).toHaveLength(1);
  expect(sent[0]).toMatchObject({ method: "POST", path: "/v1/exports" });
  expect(sent[0]?.body).toEqual(fields);
  expect(differences("POST", "/v1/exports", sent[0]?.body)).toEqual([]);
});

it.each(["fa", "en"] as const)("surfaces an unavailable renderer and refreshes retry history (%s)", async (locale) => {
  next.locale = locale;
  problem(503, "EXPORT_UNAVAILABLE");
  const result = await run("makeExport", { resume_id: ID, format: "pdf", language: locale });
  expect(result).toMatchObject({ ok: false, error: { title: MESSAGES[locale].errors.codes.EXPORT_UNAVAILABLE } });
  expect(JSON.stringify(result)).not.toContain("internal words");
  expect(next.refresh).toHaveBeenCalledTimes(1);
});

describe.each(CASES)("%s", (name, fields, method, path, body, who = {}) => {
  it("sends what the person gave, as the API takes it", async () => {
    answer(200, {});
    await run(name, fields).catch((left: unknown) => expect(left).toBeInstanceOf(Left));
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ method, path });
    expect(sent[0]?.body).toEqual(body);
    expect(sent[0]?.headers.Authorization).toBe(who.anonymous ? undefined : "Bearer person-token");
    expect(sent[0]?.headers["X-Resana-Org"]).toBe(who.anonymous || who.personal ? undefined : "org_old");
    expect(differences(method, path, sent[0]?.body)).toEqual([]);
    expect(next.refresh).toHaveBeenCalled();
  });

  it("says in the person's language why the API refused, and keeps the page", async () => {
    problem(409, "TOO_MANY_REQUESTS");
    const fa = await run(name, fields);
    expect(fa).toMatchObject({ ok: false, error: { title: translator("errors.codes", "fa")("TOO_MANY_REQUESTS" as never) } });
    next.locale = "en";
    const en = await run(name, fields);
    expect(en).toMatchObject({ ok: false, error: { title: translator("errors.codes", "en")("TOO_MANY_REQUESTS" as never) } });
    expect(JSON.stringify([fa, en])).not.toContain("internal words");
    expect(next.refresh).not.toHaveBeenCalled();
  });

  it("says that nothing was done when the API is down", async () => {
    answer(502, "<html>Bad gateway</html>");
    const errors = MESSAGES.fa.errors;
    expect(await run(name, fields)).toMatchObject({ ok: false, error: { title: errors.genericTitle, detail: errors.genericBody } });
    expect(next.refresh).not.toHaveBeenCalled();
  });
});

describe("an id from the page", () => {
  const withId = CASES.flatMap(([name, fields, , path]) =>
    Object.entries(fields).flatMap(([field, value]) => (typeof value === "string" && path.split("/").includes(value) ? [[name, field, fields] as const] : [])),
  );
  it.each(withId)("%s refuses another address as %s", async (name, field, fields) => {
    answer(200, {});
    for (const bad of ["../", "x/../../other", "%2e%2e%2f", "a/b", "a?b", "a#b", ".", "..", ""]) {
      const given = Array.isArray(fields) ? fields.with(Number(field), bad) : { ...fields, [field]: bad };
      await expect(run(name, given)).rejects.toThrow("Invalid ");
    }
    await expect(actions.saveResume("../x", 1, [])).rejects.toThrow("Invalid id");
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe("saving while the person types", () => {
  const steps = [{ op: "add" as const, path: "/summary/fa", value: "متن تازه" }];
  it("names the revision it changes, and gives the new one", async () => {
    answer(200, { version: 5 });
    expect(await actions.saveResume(ID, 4, steps)).toEqual({ revision: 5 });
    expect(sent[0]).toMatchObject({ method: "PATCH", path: RESUME, body: steps, headers: { "If-Match": '"4"' } });
  });
  it("never writes over what another tab saved first", async () => {
    answer(412, { type: "about:blank", title: "x", status: 412, current_revision: 9 });
    expect(await actions.saveResume(ID, 4, steps)).toEqual({ conflict: 9 });
    expect(sent).toHaveLength(1);
  });
  it("returns the merged document after a confirmed retry and reads without writing for a reverted edit", async () => {
    const content = { basics: { headline: { fa: "عنوان تازه" } }, summary: { fa: "متن تازه" } };
    answer(200, { version: 10, current_version: { content } });
    expect(await actions.saveResume(ID, 9, steps, true)).toEqual({ revision: 10, content });
    expect(sent[0]).toMatchObject({ method: "PATCH", path: RESUME, body: steps, headers: { "If-Match": '"9"' } });
    expect(await actions.saveResume(ID, 10, [], true)).toEqual({ revision: 10, content });
    expect(sent[1]).toMatchObject({ method: "GET", path: RESUME, body: undefined });
    expect(await actions.saveResume(ID, 9, [], true)).toEqual({ conflict: 10 });
    expect(sent.map(({ method }) => method)).toEqual(["PATCH", "GET", "GET"]);
  });
  it("never marks a save complete on a missing revision or incomplete conflict response", async () => {
    answer(200, {});
    expect(await actions.saveResume(ID, 4, steps)).toEqual({ failed: "" });
    answer(200, { version: 4 });
    expect(await actions.saveResume(ID, 4, steps)).toEqual({ failed: "" });
    answer(200, { version: 5 });
    expect(await actions.saveResume(ID, 4, steps, true)).toEqual({ failed: "" });
  });
  it("says why it was not saved", async () => {
    answer(502, "");
    expect(await actions.saveResume(ID, 4, steps)).toEqual({ failed: "مشکلی پیش آمد" });
  });
});

describe("bringing an old version back", () => {
  const old = { content: { summary: { fa: "متن پیشین" } } };
  it("saves it as a new version over the newest one", async () => {
    answers({ [`GET ${RESUME}/versions/${OTHER}`]: [200, old], [`GET ${RESUME}`]: [200, HAVE] });
    await expect(run("restoreVersion", { id: ID, version_id: OTHER })).rejects.toThrow(`/resumes/${ID}`);
    expect(sent.at(-1)).toMatchObject({ method: "PATCH", path: RESUME, body: old, headers: { "If-Match": '"4"' } });
  });
  it("changes nothing when the version is gone", async () => {
    answers({ [`GET ${RESUME}`]: [200, HAVE] }, [404, { type: "about:blank", title: "x", status: 404, code: "NOT_FOUND" }]);
    expect(await run("restoreVersion", { id: ID, version_id: OTHER })).toMatchObject({ ok: false, error: { status: 404 } });
    expect(sent.every(({ method }) => method === "GET")).toBe(true);
  });
});

describe("a suggestion", () => {
  const chosen = { id: OTHER, resume_id: ID, version: "4", after: "پیشنهاد" };
  it("goes in only where the sentence it was made for still stands", async () => {
    answer(200, { status: "accepted", version: 5 });
    expect(await run("acceptSuggestion", chosen)).toMatchObject({ ok: true });
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({
      method: "POST",
      path: `/v1/suggestions/${OTHER}/apply`,
      body: { resume_id: ID, version: 4, after: "پیشنهاد" },
    });
    await run("acceptSuggestion", { ...chosen, after: "متن خودم" });
    expect(sent.at(-1)?.body).toEqual({ resume_id: ID, version: 4, after: "متن خودم" });
  });
  it("is not marked as taken when the sentence has changed", async () => {
    answer(422, { type: "about:blank", title: "x", status: 422 });
    expect(await run("acceptSuggestion", chosen)).toEqual({ ok: false, error: { status: 422, title: "این جمله در رزومه تغییر کرده است و پیشنهاد دیگر با آن نمی‌خواند" } });
    expect(sent).toHaveLength(1);
    expect(next.refresh).not.toHaveBeenCalled();
  });
  it("preserves an explicit evidence refusal", async () => {
    problem(422, "FACT_LOCK_FAILED");
    expect(await run("acceptSuggestion", chosen)).toMatchObject({ ok: false, error: { code: "FACT_LOCK_FAILED" } });
    expect(next.refresh).not.toHaveBeenCalled();
  });
});

describe("a draft that was made in the background", () => {
  const task = `/v1/ai/tasks/${OTHER}`;
  const created_at = "2026-01-01T00:00:00+00:00";
  it.each([
    ["keepStory", "keep-story", "resumes", { title: "رزومهٔ من" }],
    ["writeByHand", "manual-letter", "letters", { text: "متن خودم" }],
  ] as const)("%s consumes a reviewed task in one request", async (name, route, destination, fields) => {
    const path = `${task}/${route}`;
    answers({ [`POST ${path}`]: [201, { id: ID }] });
    await expect(run(name, { id: OTHER, created_at, ...fields })).rejects.toThrow(`/${destination}/${ID}`);
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ method: "POST", path, body: { ...fields, created_at } });
    problem(404, "NOT_FOUND");
    expect(await run(name, { id: OTHER, created_at, ...fields })).toMatchObject({ ok: false, error: { status: 404 } });
    expect(sent.some(({ method }) => method === "DELETE")).toBe(false);
  });
});

describe("a badge", () => {
  const BADGES = "GET /v1/pages/badges";
  const badge = { id: "quera:1", source: "quera", url: "https://quera.org/new", date: "2026-05-01" };
  const chosen = { id: badge.id, resume_id: ID, name: "گواهی پایتون", language: "fa" };
  it.each([404, 409])("requires another review after a withdrawn or changed badge (%s)", async (status) => {
    problem(status, status === 404 ? "NOT_FOUND" : "BADGE_SELECTION_CHANGED");
    expect(await run("showBadges", { visible: [ID], previously_shown: [ID] })).toMatchObject({
      ok: false,
      error: { status, title: MESSAGES.fa.errors.codes.BADGE_SELECTION_CHANGED },
    });
    expect(sent).toHaveLength(1);
    expect(sent[0]?.body).toEqual({ visible: [ID], previously_shown: [ID], shown: [] });
  });
  it("is added after the certificates that are there", async () => {
    answers({ [BADGES]: [200, [badge]], [`GET ${RESUME}`]: [200, HAVE] });
    expect(await run("addBadge", chosen)).toMatchObject({ ok: true });
    expect(sent[0]?.query).toBe("?badge_id=quera%3A1");
    const [step] = sent.at(-1)?.body as { op: string; path: string; value: Record<string, unknown>[] }[];
    expect(step).toMatchObject({ op: "add", path: "/certificates" });
    expect(step?.value[0]).toEqual(HAVE.current_version.content.certificates[0]);
    expect(step?.value[1]).toMatchObject({ name: { fa: "گواهی پایتون" }, issue_date: "2026-05-01", url: badge.url });
  });
  it("is refused when it was taken back or is there already", async () => {
    answers({ [BADGES]: [200, []], [`GET ${RESUME}`]: [200, HAVE] });
    expect(await run("addBadge", chosen)).toMatchObject({ ok: false, error: { title: "این گواهی دیگر معتبر نیست" } });
    answers({ [BADGES]: [200, [{ ...badge, url: "https://quera.org/old" }]], [`GET ${RESUME}`]: [200, HAVE] });
    expect(await run("addBadge", chosen)).toMatchObject({ ok: false, error: { title: "این گواهی در رزومه هست" } });
    expect(sent.every(({ method }) => method === "GET")).toBe(true);
  });
});

describe("a link with a password", () => {
  it("keeps only the pass, for as long as the API says", async () => {
    answer(200, { pass: "pass-1", seconds: 3600 });
    await run("unlockLink", { token: "sara-rezaei", password: "رمز عبور ۱" });
    expect(sent[0]?.headers.Authorization).toBeUndefined();
    expect(next.set).toHaveBeenCalledWith(expect.stringMatching(/^vitrin_share_[0-9a-f]{16}$/), "pass-1", expect.objectContaining({ httpOnly: true, maxAge: 3600 }));
  });
  it("says that the password is wrong, without a sign-in page", async () => {
    problem(403, "WRONG_PASSWORD");
    expect(await run("unlockLink", { token: "sara-rezaei", password: "x" })).toMatchObject({ ok: false, error: { title: translator("errors.codes", "fa")("WRONG_PASSWORD" as never) } });
    problem(401, "PASSWORD_NEEDED");
    expect(await run("leaveComment", { token: "sara-rezaei" })).toMatchObject({ ok: false, error: { status: 401 } });
    expect(next.set).not.toHaveBeenCalled();
  });
});

it("a page that is not public is never listed by search engines", async () => {
  answer(200, {});
  await run("publishPage", { visibility: "unlisted", indexable: "on" });
  expect(sent[0]?.body).toEqual({ publish: true, visibility: "unlisted", indexable: false });
});

it("a link opens nothing that the person did not switch on", async () => {
  answer(201, {});
  await run("shareResume", { resume_id: ID });
  expect(sent[0]?.body).toEqual({ resume_id: ID, mode: "latest", expires_in_days: 7, allow_download: false, show_contacts: false, allow_comments: false, card: false });
});

it("a comment proposes other words only for a line", async () => {
  answer(201, {});
  await run("leaveComment", { token: "sara-rezaei", author: "کاوه مرادی", path: "/summary/fa", proposal: "متن بهتر" });
  expect(sent[0]?.body).toMatchObject({ path: "/summary/fa", proposal: "متن بهتر" });
});

it("sends one atomic choice and refuses an empty skill selection", async () => {
  problem(409, "TOO_MANY_REQUESTS");
  expect(await run("confirmSkills", { id: ID, skill: ["پایتون", "جاوا"] })).toMatchObject({ ok: false });
  expect(sent).toHaveLength(1);
  expect(sent[0]?.body).toEqual({ skills: ["پایتون", "جاوا"] });
  expect(await run("confirmSkills", { id: ID })).toMatchObject({ ok: false, error: { status: 422 } });
  expect(sent).toHaveLength(1);
});

it.each(["fa", "en"] as const)("reports a replayed confirmation without claiming new facts (%s)", async (locale) => {
  next.locale = locale;
  answer(200, { added: 0 });
  expect(await run("confirmSkills", { id: ID, skill: ["Django"] })).toMatchObject({
    ok: true, message: translator("tailoring", locale)("alreadyConfirmed" as never),
  });
  expect(next.refresh).toHaveBeenCalledOnce();
});

it("opens what was made, and leaves the page of what is gone", async () => {
  answer(201, { id: OTHER, tailoring_id: OTHER, left: 0, resume: { id: OTHER } });
  const opened: [Name, Fields, string][] = [
    ["createResume", { title: "x" }, `/resumes/${OTHER}`],
    ["saveDraft", ["x", {}], `/resumes/${OTHER}`],
    ["duplicateResume", { id: ID }, `/resumes/${OTHER}`],
    ["takeFromBase", { id: ID, base_version_id: OTHER, leave: "1" }, `/resumes/${ID}`],
    ["draftFromStory", { _idem: OTHER }, `/working/${OTHER}`],
    ["tailorResume", { master_id: ID }, `/tailor/${OTHER}`],
    ["tailorResume", { master_id: ID, mode: "balanced", jaryan_job_id: "j1", _idem: OTHER }, `/working/${OTHER}`],
    ["writeLetter", { _idem: OTHER, about: `resume:${ID}`, job_text: "x" }, `/working/${OTHER}`],
    ["applyImport", { id: ID }, `/resumes/${OTHER}`],
    ["deleteLetter", { id: ID }, "/letters"],
    ["forgetTask", { id: ID }, "/"],
  ];
  for (const [name, fields, page] of opened) await expect(run(name, fields)).rejects.toThrow(page);
  next.locale = "en";
  await expect(run("deleteLetter", { id: ID })).rejects.toThrow("/en/letters");
  answer(200, { resume: null });
  await expect(run("applyImport", { id: ID })).rejects.toThrow("/facts");
  answer(200, { redirect_url: "https://jooya.example/applications/new" });
  await expect(run("handOver", { id: ID })).rejects.toThrow("https://jooya.example/applications/new");
});

it("signs in again when the session is over", async () => {
  problem(401, "UNAUTHENTICATED");
  await expect(run("deleteResume", { id: ID })).rejects.toThrow("/api/auth/login");
});

it("marks the wrong field where the person typed it, and refuses an unknown kind of fact", async () => {
  problem(422, "VALIDATION_ERROR", [{ name: "body.to" }, { name: "body.job.title" }]);
  expect(await run("sendMail", { id: ID, version_id: ID })).toMatchObject({ error: { fields: { to: "این مورد درست نیست", title: "این مورد درست نیست" } } });
  await expect(run("addFact", { type: "salary" })).rejects.toThrow("Unknown fact type");
});

it("finds résumés by what is typed, and only the bases when asked", async () => {
  answer(200, [{ id: ID, title: "رزومهٔ محصول" }]);
  expect(await actions.findResumes("محصول", "master")).toEqual({ ok: true, data: [{ value: ID, label: "رزومهٔ محصول" }] });
  const query = new URLSearchParams(sent[0]?.query);
  expect([query.get("q"), query.get("kind")]).toEqual(["محصول", "master"]);
});

it("remembers only a workspace the person belongs to", async () => {
  expect(await run("chooseWorkspace", { org_id: "org_2" })).toEqual({ ok: true });
  expect(next.set).toHaveBeenCalledWith(expect.any(String), "org_2", expect.objectContaining({ httpOnly: true, sameSite: "lax" }));
  next.set.mockClear();
  expect(await run("chooseWorkspace", { org_id: "org_9" })).toMatchObject({ ok: false, error: { status: 403 } });
  expect(next.set).not.toHaveBeenCalled();
  expect(await run("chooseWorkspace", {})).toEqual({ ok: true });
  expect(next.drop).toHaveBeenCalled();
});

it("has words in both languages for every reason the API refuses with", () => {
  const source = path.resolve(import.meta.dirname, "../../../api/src");
  const code = readdirSync(source, { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".py"))
    .map((file) => readFileSync(path.join(source, file), "utf8"))
    .join("\n");
  const codes = new Set([...code.matchAll(/problem\(\s*\d+,\s*"([a-z_-]+)"/g)].map((found) => String(found[1]).toUpperCase().replaceAll("-", "_")));
  expect(codes.size).toBeGreaterThan(30);
  for (const locale of ["fa", "en"] as const) {
    const t = translator("errors.codes", locale);
    expect([...codes].filter((one) => !t.has(one as never))).toEqual([]);
  }
});
