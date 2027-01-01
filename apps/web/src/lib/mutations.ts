"use server";

import { refresh } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { getPathname } from "@/i18n/navigation";
import type { ActionResult } from "./action-result";
import { flag, list, pathId, settle, text } from "./actions";
import { call } from "./api/raw";
import { ORG_COOKIE } from "./constants";
import { env } from "./env";
import { FACT_FIELDS, type FactType } from "./facts";
import { int, latin, safeId } from "./form";
import { said, type Content, type Lang, type PatchStep } from "./resume";
import { type Choice, resumeChoices } from "./resumes";
import { getMe } from "./session";
import { passCookie, sharePass } from "./share-pass";
import type { Analysis, Import, PageBadge, Resume, ResumeDetail, Rewrite, ShareLink, Tailoring, Task } from "./types";

type Method = "POST" | "PUT" | "PATCH" | "DELETE";
const send = async <T,>(method: Method, path: string, body?: unknown) => settle(await call<T>(method, path, { body }));
/** Something short a model writes while the person waits. Core gives each question a minute, and a text is checked by a second one. */
const ask = async <T,>(path: string, body: unknown, seconds = 130) => settle(await call<T>("POST", path, { body, seconds }));

async function go(href: string): Promise<never> {
  redirect(getPathname({ href: href as "/", locale: await getLocale() }));
}

const lang = (form: FormData, name = "language"): Lang => (form.get(name) === "en" ? "en" : "fa");

// ---- résumés

/** For a field that chooses among more résumés than it lists. */
export async function findResumes(q: string, kind?: "master"): Promise<ActionResult<Choice[]>> {
  const { options } = await resumeChoices({ q: q.slice(0, 200), kind: kind === "master" ? kind : undefined });
  return { ok: true, data: options };
}

export async function createResume(form: FormData): Promise<ActionResult> {
  const result = await send<ResumeDetail>("POST", "/v1/resumes", { title: text(form, "title") ?? "" });
  return result.ok && result.data ? go(`/resumes/${result.data.id}`) : result;
}

/** A draft the person has read becomes their résumé. */
export async function saveDraft(title: string, content: Content): Promise<ActionResult> {
  const result = await send<ResumeDetail>("POST", "/v1/resumes", { title, content });
  return result.ok && result.data ? go(`/resumes/${result.data.id}`) : result;
}

export async function duplicateResume(form: FormData): Promise<ActionResult> {
  const t = await getTranslations("resumes");
  const title = t("copyOf", { title: text(form, "title") ?? "" }).slice(0, 255);
  const result = await send<ResumeDetail>("POST", `/v1/resumes/${pathId(form, "id")}/duplicate`, { title });
  return result.ok && result.data ? go(`/resumes/${result.data.id}`) : result;
}

export async function renameResume(form: FormData): Promise<ActionResult> {
  return send("PUT", `/v1/resumes/${pathId(form, "id")}/title`, { title: text(form, "title") ?? "" });
}

export async function deleteResume(form: FormData): Promise<ActionResult> {
  return send("DELETE", `/v1/resumes/${pathId(form, "id")}`);
}

export async function restoreResume(form: FormData): Promise<ActionResult> {
  return send("POST", `/v1/resumes/${pathId(form, "id")}/undelete`);
}

export type Saved = { revision: number; content?: Content } | { conflict: number } | { failed: string };

/** Autosave. Says when somebody else (another tab, a second device) saved first, and never overwrites that by itself. */
export async function saveResume(id: string, revision: number, steps: PatchStep[], reconcile = false): Promise<Saved> {
  const path = `/v1/resumes/${safeId(id, "id")}`;
  // Reverting the local edits during a conflict leaves nothing to patch.
  // Read the actual saved version instead of creating an empty revision.
  const { data, error, response } = steps.length
    ? await call<ResumeDetail>("PATCH", path, { body: steps, headers: { "If-Match": `"${revision}"` } })
    : await call<ResumeDetail>("GET", path);
  if (data) {
    if (!Number.isSafeInteger(data.version) || data.version < 1 || (steps.length && data.version <= revision)) {
      return { failed: "" };
    }
    if (!reconcile) return { revision: data.version };
    const content = data.current_version?.content;
    if (!content || typeof content !== "object" || Array.isArray(content)) return { failed: "" };
    if (!steps.length && data.version !== revision) return { conflict: data.version };
    return { revision: data.version, content };
  }
  if (response.status === 412) return { conflict: Number((error as { current_revision?: number })?.current_revision ?? 0) };
  const result = await settle({ error, response });
  return { failed: result.ok ? "" : result.error.title };
}

export async function analyzeResume(id: string): Promise<ActionResult<Analysis>> {
  return settle(await call<Analysis>("POST", "/v1/ai/analyze", { body: { resume_id: id } }));
}

export async function restoreVersion(form: FormData): Promise<ActionResult> {
  const path = `/v1/resumes/${pathId(form, "id")}`;
  const [old, now] = await Promise.all([
    call<{ content: Content }>("GET", `${path}/versions/${pathId(form, "version_id")}`),
    call<ResumeDetail>("GET", path),
  ]);
  if (!old.data) return settle(old);
  if (!now.data) return settle(now);
  const saved = await settle(
    await call("PATCH", path, { body: { content: old.data.content }, headers: { "If-Match": `"${now.data.version}"` } }),
  );
  return saved.ok ? go(`/resumes/${pathId(form, "id")}`) : saved;
}

/** Takes chosen changes of the base into a copy, or puts all of them away until the base changes again. */
export async function takeFromBase(form: FormData): Promise<ActionResult> {
  const id = pathId(form, "id");
  const leave = form.get("leave") === "1";
  const result = await send<{ left: number }>("POST", `/v1/resumes/${id}/base`, {
    base_version_id: pathId(form, "base_version_id"),
    take: leave ? [] : list(form, "take"),
    leave_rest: leave,
  });
  return result.ok && result.data?.left === 0 ? go(`/resumes/${id}`) : result;
}

export async function putStepAway(form: FormData): Promise<ActionResult> {
  return send("POST", "/v1/next-steps/put-away", { key: text(form, "key") ?? "" });
}

// ---- writing help: nothing here changes a résumé by itself

export async function rewriteLine(resumeId: string, path: string, line: string): Promise<ActionResult<Rewrite>> {
  return ask("/v1/ai/rewrite", { bullet_text: line, resume_id: resumeId, path });
}

/** The person answers the question about a line; the answer is kept as a fact of theirs. */
export async function answerQuestion(answer: string): Promise<ActionResult> {
  return send("POST", "/v1/facts", { type: "metric", payload: { text: answer }, provenance: "user_answer" });
}

export async function translateText(value: string, to: Lang): Promise<ActionResult<{ translated_text: string }>> {
  return ask("/v1/ai/translate", { text: value, source_lang: to === "fa" ? "en" : "fa", target_lang: to });
}

export async function draftFromStory(form: FormData): Promise<ActionResult> {
  return begin("story", form, { user_story: text(form, "user_story") ?? "", language: lang(form) });
}

/** The draft the person has read becomes a résumé, and is no longer kept as a draft. */
export async function keepStory(form: FormData): Promise<ActionResult> {
  const path = `/v1/ai/tasks/${pathId(form, "id")}/keep-story`;
  const saved = await send<{ id: string }>("POST", path, {
    created_at: text(form, "created_at"),
    title: text(form, "title") ?? "",
  });
  if (!saved.ok && saved.error.status === 404) {
    return { ok: false, error: { status: 404, title: (await getTranslations("working"))("alreadySaved") } };
  }
  return saved.ok && saved.data ? go(`/resumes/${saved.data.id}`) : saved;
}

// ---- longer work, which goes on when the page is closed

/** The form's own key names the work, so sending it twice starts it once. */
async function begin(kind: Task["kind"], form: FormData, body: Record<string, unknown>): Promise<ActionResult> {
  const result = await send<Task>("POST", `/v1/ai/tasks/${kind}`, { id: pathId(form, "_idem"), ...body });
  return result.ok && result.data ? go(`/working/${result.data.id}`) : result;
}

export async function cancelTask(form: FormData): Promise<ActionResult> {
  return send("POST", `/v1/ai/tasks/${pathId(form, "id")}/cancel`);
}

export async function startAgain(form: FormData): Promise<ActionResult> {
  return send("POST", `/v1/ai/tasks/${pathId(form, "id")}/again`, { without_model: form.get("without_model") === "1" });
}

export async function forgetTask(form: FormData): Promise<ActionResult> {
  const result = await send("DELETE", `/v1/ai/tasks/${pathId(form, "id")}`);
  return result.ok ? go("/") : result;
}

/** The assistant did not write it, so the person did. */
export async function writeByHand(form: FormData): Promise<ActionResult> {
  const path = `/v1/ai/tasks/${pathId(form, "id")}/manual-letter`;
  const saved = await send<{ id: string }>("POST", path, {
    created_at: text(form, "created_at"),
    text: text(form, "text") ?? "",
  });
  if (!saved.ok && saved.error.status === 404) {
    return { ok: false, error: { status: 404, title: (await getTranslations("working"))("alreadySaved") } };
  }
  return saved.ok && saved.data ? go(`/letters/${saved.data.id}`) : saved;
}

export async function decide(id: string, decision: "accepted" | "edited" | "rejected"): Promise<ActionResult> {
  return send("POST", `/v1/suggestions/${safeId(id, "id")}/decision`, { decision });
}

/** Puts one suggestion into the résumé, only while the sentence it was made for still stands there. */
export async function acceptSuggestion(form: FormData): Promise<ActionResult> {
  const result = await send("POST", `/v1/suggestions/${pathId(form, "id")}/apply`, {
    resume_id: pathId(form, "resume_id"), version: int(form, "version"), after: text(form, "after") ?? "",
  });
  if (!result.ok && result.error.status === 422 && result.error.code !== "FACT_LOCK_FAILED") {
    const t = await getTranslations("tailoring");
    return { ok: false, error: { status: 422, title: t("moved") } };
  }
  return result;
}

export async function rejectSuggestion(form: FormData): Promise<ActionResult> {
  return decide(pathId(form, "id"), "rejected");
}

// ---- facts and words

function payloadOf(form: FormData, type: FactType) {
  const payload: Record<string, string> = {};
  for (const name of FACT_FIELDS[type]) {
    const value = text(form, name);
    if (value) payload[name] = name.endsWith("_date") ? value.replace(/[۰-۹٠-٩]/gu, latin) : value;
  }
  return payload;
}

const factType = (form: FormData): FactType => {
  const type = text(form, "type") ?? "";
  if (!(type in FACT_FIELDS)) throw new Error("Unknown fact type");
  return type as FactType;
};

export async function addFact(form: FormData): Promise<ActionResult> {
  const type = factType(form);
  return send("POST", "/v1/facts", { type, payload: payloadOf(form, type) });
}

export async function changeFact(form: FormData): Promise<ActionResult> {
  const kept = JSON.parse(text(form, "payload") ?? "{}") as Record<string, unknown>;
  const type = factType(form);
  const locale = lang(form, "fact_locale");
  const edits = payloadOf(form, type);
  for (const name of FACT_FIELDS[type]) {
    if (!form.has(name)) continue;
    const prior = kept[name];
    // Compare what the input could show, before normalizing digits or replacing an
    // imported value. A blank control can represent a field this editor cannot display.
    const shown = said(prior, locale);
    const initial = name === "description" || name === "text" ? shown.replace(/\r\n?/g, "\n") : shown.replace(/[\r\n]/g, "");
    if ((text(form, name) ?? "").replace(/\r\n?/g, "\n") === initial.trim()) continue;
    const value = edits[name];
    if (prior && typeof prior === "object" && ("fa" in prior || "en" in prior)) {
      const translations: Record<string, unknown> = { ...prior };
      if (value) translations[locale] = value;
      else delete translations[locale];
      if (Object.keys(translations).length) kept[name] = translations;
      else delete kept[name];
    } else if (value) kept[name] = value;
    else delete kept[name];
  }
  return send("PATCH", `/v1/facts/${pathId(form, "id")}`, { payload: kept });
}

export async function confirmFact(form: FormData): Promise<ActionResult> {
  return send("POST", `/v1/facts/${pathId(form, "id")}/confirm`);
}

export async function rejectFact(form: FormData): Promise<ActionResult> {
  return send("POST", `/v1/facts/${pathId(form, "id")}/reject`);
}

export async function deleteFact(form: FormData): Promise<ActionResult> {
  return send("DELETE", `/v1/facts/${pathId(form, "id")}`);
}

export async function addMilestone(form: FormData): Promise<ActionResult> {
  return send("POST", `/v1/milestones/${pathId(form, "id")}/facts`);
}

export async function putAwayMilestone(form: FormData): Promise<ActionResult> {
  return send("DELETE", `/v1/milestones/${pathId(form, "id")}`);
}

/** Skills a job asks for that the person has but never wrote down. */
export async function confirmSkills(form: FormData): Promise<ActionResult> {
  const t = await getTranslations("tailoring");
  const skills = list(form, "skill");
  if (!skills.length) return { ok: false, error: { status: 422, title: t("chooseSkill") } };
  const result = await send<{ added: number }>("POST", `/v1/tailorings/${pathId(form, "id")}/confirm-skills`, { skills });
  if (!result.ok) return result;
  return { ...result, message: result.data?.added === 0 ? t("alreadyConfirmed") : t("confirmed") };
}

export async function addTerm(form: FormData): Promise<ActionResult> {
  return send("POST", "/v1/glossary", { kind: text(form, "kind") ?? "term", fa: text(form, "fa") ?? "", en: text(form, "en") ?? "" });
}

export async function deleteTerm(form: FormData): Promise<ActionResult> {
  return send("DELETE", `/v1/glossary/${pathId(form, "id")}`);
}

// ---- imports (files go through /api/imports)

export async function retryImport(form: FormData): Promise<ActionResult> {
  return ask<Import>(`/v1/imports/${pathId(form, "id")}/retry`, undefined);
}

export async function applyImport(form: FormData): Promise<ActionResult> {
  const id = pathId(form, "id");
  const result = await send<{ resume: Resume | null }>("POST", `/v1/imports/${id}/apply`, {
    fact_ids: list(form, "fact_id"),
    create_resume_title: flag(form, "make_resume") ? text(form, "title") : undefined,
  });
  if (!result.ok) return result;
  return go(result.data?.resume ? `/resumes/${result.data.resume.id}` : "/facts");
}

export async function discardImport(form: FormData): Promise<ActionResult> {
  return send("DELETE", `/v1/imports/${pathId(form, "id")}`);
}

// ---- jobs and letters

export async function tailorResume(form: FormData): Promise<ActionResult> {
  const mode = form.get("mode") === "balanced" ? "balanced" : "conservative";
  const body = {
    master_id: pathId(form, "master_id"),
    ...(text(form, "jaryan_job_id") ? { jaryan_job_id: text(form, "jaryan_job_id") } : { job_text: text(form, "job_text") ?? "" }),
    job_title: text(form, "job_title"),
    company: text(form, "company"),
    language: lang(form),
    mode,
  };
  if (mode === "balanced") return begin("tailor", form, body);
  // by rules only: no model is asked, so it is ready at once
  const result = await send<Tailoring>("POST", "/v1/ai/tailor", body);
  return result.ok && result.data ? go(`/tailor/${result.data.tailoring_id}`) : result;
}

export async function writeLetter(form: FormData): Promise<ActionResult> {
  const about = text(form, "about") ?? "";
  const [kind, id] = about.split(":");
  return begin("letter", form, {
    ...(kind === "tailoring"
      ? { tailoring_id: id }
      : { resume_id: id, job: { text: text(form, "job_text"), title: text(form, "job_title"), company: text(form, "company") } }),
    language: lang(form),
    tone: form.get("tone") === "friendly" ? "friendly" : "formal",
    length: form.get("length") === "short" ? "short" : "standard",
  });
}

export async function saveLetter(form: FormData): Promise<ActionResult> {
  return send("PUT", `/v1/cover-letters/${pathId(form, "id")}`, { content: text(form, "content") ?? "" });
}

export async function deleteLetter(form: FormData): Promise<ActionResult> {
  const result = await send("DELETE", `/v1/cover-letters/${pathId(form, "id")}`);
  return result.ok ? go("/letters") : result;
}

// ---- files and links

export async function makeExport(form: FormData): Promise<ActionResult> {
  const result = await ask(
    "/v1/exports",
    {
      ...(form.has("version_id") ? { version_id: pathId(form, "version_id") } : { resume_id: pathId(form, "resume_id") }),
      format: text(form, "format"),
      language: lang(form),
    },
    100,
  );
  // The API kept a failed attempt and its immutable version, so make Retry visible immediately.
  if (!result.ok && result.error.code === "EXPORT_UNAVAILABLE") refresh();
  return result;
}

/** Gives a file to another product through Core and goes on to that product's own page. */
export async function handOver(form: FormData): Promise<ActionResult> {
  const result = await send<{ redirect_url: string }>("POST", `/v1/exports/${pathId(form, "id")}/handoff`, { product: "jooya" });
  if (!result.ok || !result.data) return result;
  redirect(result.data.redirect_url);
}

/** The size and spacing that would put a résumé on one page. The person decides whether to use them. */
export async function fitResume(id: string, to: Lang): Promise<ActionResult<{ text_size: number; spacing: number; margin: number }>> {
  return ask(`/v1/resumes/${safeId(id, "id")}/fit?language=${to}`, undefined, 100);
}

export async function shareResume(form: FormData): Promise<ActionResult<ShareLink & { url: string; qr: string }>> {
  return send("POST", "/v1/share-links", {
    resume_id: pathId(form, "resume_id"),
    mode: form.get("mode") === "fixed_version" ? "fixed_version" : "latest",
    expires_in_days: Number(text(form, "days") ?? 7),
    allow_download: flag(form, "allow_download"),
    show_contacts: flag(form, "show_contacts"),
    allow_comments: flag(form, "allow_comments"),
    card: flag(form, "card"),
    purpose: text(form, "purpose"),
    slug: text(form, "slug")?.toLowerCase(),
    password: text(form, "password"),
  });
}

export async function changeLink(form: FormData): Promise<ActionResult> {
  return send("PATCH", `/v1/share-links/${pathId(form, "id")}`, {
    ...Object.fromEntries(["allow_download", "show_contacts", "allow_comments", "card"].map((name) => [name, flag(form, name)])),
    ...(text(form, "password") ? { password: text(form, "password") } : {}),
  });
}

export async function revokeLink(form: FormData): Promise<ActionResult> {
  return send("DELETE", `/v1/share-links/${pathId(form, "id")}`);
}

export async function acceptComment(form: FormData): Promise<ActionResult> {
  return send("POST", `/v1/share-comments/${pathId(form, "id")}/accept`);
}

export async function closeComment(form: FormData): Promise<ActionResult> {
  return send("POST", `/v1/share-comments/${pathId(form, "id")}/close`);
}

export interface MailReview {
  body: string;
  title: string;
  versionId: string;
  versionNo: number;
}

/** Bind the review to the immutable version. A later edit in a second tab must not alter the copy that leaves. */
export async function draftMail(form: FormData): Promise<ActionResult<MailReview>> {
  const resume = await call<ResumeDetail>("GET", `/v1/resumes/${pathId(form, "resume_id")}`);
  if (!resume.response.ok) return settle<MailReview>({ error: resume.error, response: resume.response });
  const version = resume.data?.current_version;
  if (!resume.data?.title || !version?.id || !Number.isSafeInteger(version.version_no)) {
    return { ok: false, error: { status: 409, title: (await getTranslations("mail"))("versionUnavailable") } };
  }
  const review = await send<{ body: string }>("POST", "/v1/sendings/draft", {
    message: text(form, "message") ?? "",
    language: lang(form),
    password: text(form, "password"),
  });
  if (!review.ok) return review;
  if (!review.data?.body) return { ok: false, error: { status: 503, title: (await getTranslations("mail"))("versionUnavailable") } };
  return { ok: true, data: { body: review.data.body, title: resume.data.title, versionId: version.id, versionNo: version.version_no } };
}

/** `id` is made by the page when the draft is shown, so a second press sends nothing more. */
export async function sendMail(form: FormData): Promise<ActionResult> {
  return ask(
    "/v1/sendings",
    {
      id: pathId(form, "id"),
      version_id: pathId(form, "version_id"),
      to: text(form, "to") ?? "",
      subject: text(form, "subject") ?? "",
      message: text(form, "message") ?? "",
      language: lang(form),
      allow_download: flag(form, "allow_download"),
      password: text(form, "password"),
    },
    40,
  );
}

// ---- readers of a share link, without an account

export async function unlockLink(form: FormData): Promise<ActionResult> {
  const token = pathId(form, "token");
  const { data, error, response } = await call<{ pass: string; seconds: number }>("POST", `/v1/public/share/${token}/unlock`, {
    anonymous: true,
    body: { password: String(form.get("password") ?? "") },
  });
  if (!data) return settle({ error, response });
  (await cookies()).set(passCookie(token), data.pass, {
    httpOnly: true,
    secure: env().APP_URL.startsWith("https://"),
    sameSite: "lax",
    path: "/",
    maxAge: data.seconds,
  });
  return settle({ data: undefined, response });
}

export async function commentChallenge(form: FormData): Promise<ActionResult<{ challenge: string; difficulty: number }>> {
  const token = pathId(form, "token");
  return settle(await call("GET", `/v1/public/share/${token}/challenge`, { anonymous: true, headers: await sharePass(token) }));
}

export async function leaveComment(form: FormData): Promise<ActionResult> {
  const token = pathId(form, "token");
  return settle(
    await call("POST", `/v1/public/share/${token}/comments`, {
      anonymous: true,
      headers: await sharePass(token),
      body: {
        author: text(form, "author") ?? "",
        text: text(form, "text") ?? "",
        path: text(form, "path"),
        proposal: text(form, "path") ? text(form, "proposal") : undefined,
        language: lang(form),
        challenge_token: text(form, "challenge") ?? "",
        nonce: Number(form.get("nonce") ?? 0),
      },
    }),
  );
}

// ---- the public page

export async function savePage(form: FormData): Promise<ActionResult> {
  return send("PUT", "/v1/pages", {
    username: (text(form, "username") ?? "").toLowerCase(),
    theme: text(form, "theme"),
    contact_enabled: flag(form, "contact_enabled"),
    resume_id: text(form, "resume_id") ?? null,
  });
}

export async function publishPage(form: FormData): Promise<ActionResult> {
  const open = form.get("visibility") === "public";
  return send("POST", "/v1/pages/publish", {
    publish: true,
    visibility: open ? "public" : "unlisted",
    indexable: open && flag(form, "indexable"),
  });
}

export async function unpublishPage(): Promise<ActionResult> {
  return send("POST", "/v1/pages/publish", { publish: false });
}

export async function markMessage(form: FormData): Promise<ActionResult> {
  return send("PATCH", `/v1/pages/messages/${pathId(form, "id")}`, { status: text(form, "status") });
}

export async function showBadges(form: FormData): Promise<ActionResult> {
  const result = await send("PATCH", "/v1/pages/badges", {
    visible: list(form, "visible"),
    previously_shown: list(form, "previously_shown"),
    shown: list(form, "badge"),
  });
  if (!result.ok && result.error.status === 404) {
    const t = await getTranslations("errors.codes");
    return { ok: false, error: { ...result.error, title: t("BADGE_SELECTION_CHANGED"), detail: undefined } };
  }
  return result;
}

/** Puts a badge among the certificates of one résumé, under the name the person gave it and with its check address. */
export async function addBadge(form: FormData): Promise<ActionResult> {
  const [badges, resume] = await Promise.all([
    call<PageBadge[]>("GET", "/v1/pages/badges", { query: { badge_id: form.get("id")?.toString() ?? "" } }),
    call<ResumeDetail>("GET", `/v1/resumes/${pathId(form, "resume_id")}`),
  ]);
  if (!badges.data) return settle(badges);
  if (!resume.data) return settle(resume);
  // read again here: a badge taken back in the meantime is not in the list any more
  const badge = badges.data.find(({ id }) => id === form.get("id"));
  const t = await getTranslations("badges");
  if (!badge) return { ok: false, error: { status: 404, title: t("gone") } };
  const to = lang(form);
  const have = resume.data.current_version.content.certificates ?? [];
  if (badge.url && have.some((item) => item.url === badge.url)) return { ok: false, error: { status: 409, title: t("already") } };
  const certificate = {
    name: { [to]: text(form, "name") ?? "" },
    issuer: { [to]: t.has(`issuers.${badge.source}`) ? t(`issuers.${badge.source}`) : badge.source },
    issue_date: badge.date,
    ...(badge.url ? { url: badge.url } : {}),
  };
  return settle(
    await call("PATCH", `/v1/resumes/${resume.data.id}`, {
      headers: { "If-Match": `"${resume.data.version}"` },
      body: [{ op: "add", path: "/certificates", value: [...have, certificate] }],
    }),
  );
}

// ---- visitors of a page, without an account

const username = (form: FormData) => encodeURIComponent(pathId(form, "username"));

export async function contactChallenge(form: FormData): Promise<ActionResult<{ challenge: string; difficulty: number }>> {
  return settle(await call("POST", `/v1/public/pages/${username(form)}/challenge`, { anonymous: true }));
}

export async function contactOwner(form: FormData): Promise<ActionResult> {
  return settle(
    await call("POST", `/v1/public/pages/${username(form)}/contact`, {
      anonymous: true,
      body: {
        sender_name: text(form, "sender_name") ?? "",
        sender_contact: text(form, "sender_contact") ?? "",
        message: text(form, "message") ?? "",
        challenge_token: text(form, "challenge") ?? "",
        nonce: Number(form.get("nonce") ?? 0),
      },
    }),
  );
}

export async function reportPage(form: FormData): Promise<ActionResult> {
  return settle(
    await call("POST", `/v1/public/pages/${username(form)}/reports`, {
      anonymous: true,
      body: { reason: text(form, "reason"), details: text(form, "details") ?? "" },
    }),
  );
}

// ---- account and support

/** An empty choice is the person's own free plan. */
export async function chooseWorkspace(form: FormData): Promise<ActionResult> {
  const org = text(form, "org_id");
  const jar = await cookies();
  if (!org) {
    jar.delete(ORG_COOKIE);
    return { ok: true };
  }
  const me = await getMe();
  if (!me?.orgs.some((o) => o.id === org)) {
    const t = await getTranslations("errors.codes");
    return { ok: false, error: { status: 403, title: t("NOT_YOUR_WORKSPACE") } };
  }
  jar.set(ORG_COOKIE, org, {
    httpOnly: true,
    secure: env().APP_URL.startsWith("https://"),
    sameSite: "lax",
    path: "/",
    maxAge: 365 * 86400,
  });
  return { ok: true };
}

export async function deleteMyData(): Promise<ActionResult> {
  return settle(await call("DELETE", "/v1/me/data", { personal: true, seconds: 60 }));
}

export async function askSupport(form: FormData): Promise<ActionResult> {
  return send("POST", "/v1/support/tickets", {
    email: text(form, "email") ?? "",
    category: text(form, "category") ?? "other",
    subject: text(form, "subject") ?? "",
    message: text(form, "message") ?? "",
  });
}

// ---- staff

export async function answerTicket(form: FormData): Promise<ActionResult> {
  return send("POST", `/v1/ops/tickets/${pathId(form, "id")}/answer`, { answer: text(form, "answer") ?? "" });
}

export async function closeReport(form: FormData): Promise<ActionResult> {
  return send("POST", `/v1/ops/reports/${pathId(form, "id")}/close`);
}

export async function suspendPage(form: FormData): Promise<ActionResult> {
  return send("POST", `/v1/ops/pages/${pathId(form, "page_id")}/suspend`, { reason: text(form, "reason") ?? "" });
}

export async function restorePage(form: FormData): Promise<ActionResult> {
  return send("POST", `/v1/ops/pages/${pathId(form, "page_id")}/restore`);
}
