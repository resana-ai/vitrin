/** Reading and changing résumé content (`resume.v1`) in the browser. */
import type { Design } from "./design";

export type Lang = "fa" | "en";
export type Text = string | { fa?: string; en?: string } | null | undefined;
export type Item = Record<string, unknown>;

export interface Content {
  schema_version?: string;
  basics?: {
    full_name?: Text;
    headline?: Text;
    summary?: Text;
    contacts?: { email?: string; phone?: string; location?: { city?: Text }; links?: { label?: string; url?: string }[] };
    [other: string]: unknown;
  };
  experience?: Item[];
  education?: Item[];
  projects?: Item[];
  certificates?: Item[];
  skills?: Item[];
  languages?: Item[];
  courses?: Item[];
  awards?: Item[];
  publications?: Item[];
  volunteering?: Item[];
  references?: Item[];
  /** Sections the person named; the design calls them `custom:<id>`. */
  custom?: OwnSection[];
  design?: Partial<Design>;
  [other: string]: unknown;
}

export interface OwnSection {
  id: string;
  title?: Text;
  items: Item[];
}

export const LISTS = ["experience", "education", "projects", "certificates", "skills", "languages", "courses", "awards", "publications", "volunteering", "references"] as const;
export type ListName = (typeof LISTS)[number];

/** The text in one language, without falling back to the other. */
export function own(value: unknown, lang: Lang): string {
  if (typeof value === "string") return isPersian(value) === (lang === "fa") ? value : "";
  if (value && typeof value === "object") return String((value as Record<string, unknown>)[lang] ?? "");
  return "";
}

/** The text in a language, else in the other one, as the printed résumé shows it. */
export function said(value: unknown, lang: Lang): string {
  if (typeof value === "string") return value;
  return own(value, lang) || own(value, "en") || own(value, "fa");
}

/** `value` with the text of one language replaced; a plain string becomes a text in two languages. */
export function withText(value: unknown, lang: Lang, text: string): { fa?: string; en?: string } {
  const both = typeof value === "string" ? (value ? { [isPersian(value) ? "fa" : "en"]: value } : {}) : ((value ?? {}) as object);
  return { ...both, [lang]: text };
}

/** Every text of one row, in the order a reader meets them. */
const ROW_TEXTS = ["position", "role", "title", "subtitle", "degree", "field_of_study", "name", "language", "company", "organization", "institution", "issuer", "publisher"] as const;

export const isPersian = (text: string) => /[\u0600-\u06ff]/.test(text);

export interface Highlight {
  text?: Text;
  /** Kept in the résumé and left out of every file, link and page. */
  hidden?: boolean;
  fact_refs?: string[];
}

/** Highlights are objects or, in imported résumés, plain strings. */
export function highlights(item: Item): Highlight[] {
  return Array.isArray(item.highlights)
    ? item.highlights.map((h) => (h && typeof h === "object" ? (h as Highlight) : { text: String(h ?? "") }))
    : [];
}

export const rows = (content: Content, list: ListName): Item[] =>
  Array.isArray(content[list]) ? (content[list] as unknown[]).map((row) => (row && typeof row === "object" ? (row as Item) : { name: String(row ?? "") })) : [];

/** Where each text stands that a résumé can have in two languages. */
export type Path = (string | number)[];
export function texts(content: Content): { path: Path; value: unknown }[] {
  const found: { path: Path; value: unknown }[] = [];
  const basics = content.basics ?? {};
  for (const key of ["full_name", "headline", "summary"]) found.push({ path: ["basics", key], value: basics[key] });
  found.push({ path: ["basics", "contacts", "location", "city"], value: basics.contacts?.location?.city });
  const add = (row: Item, path: Path) => {
    for (const key of [...ROW_TEXTS, "description"]) found.push({ path: [...path, key], value: row[key] });
    highlights(row).forEach((line, j) => found.push({ path: [...path, "highlights", j, "text"], value: line.text }));
  };
  for (const list of LISTS) rows(content, list).forEach((row, i) => add(row, [list, i]));
  (content.custom ?? []).forEach((part, k) => {
    found.push({ path: ["custom", k, "title"], value: part.title });
    part.items.forEach((row, i) => add(row, ["custom", k, "items", i]));
  });
  return found;
}

const another = (lang: Lang): Lang => (lang === "fa" ? "en" : "fa");

/** Texts the person wrote in the other language only. */
export const untranslated = (content: Content, to: Lang) =>
  texts(content)
    .filter(({ value }) => !own(value, to) && own(value, another(to)))
    .map(({ path, value }) => ({ path, text: own(value, another(to)) }));

/** Nothing is written in this language, though the other one has text. */
export const noText = (content: Content, lang: Lang) => !texts(content).some(({ value }) => own(value, lang)) && untranslated(content, lang).length > 0;

/** The résumé as the lines a reader sees, in one language. */
export function lines(content: Content, lang: Lang): string[] {
  const basics = content.basics ?? {};
  const say = (value: unknown) => said(value, lang).trim();
  const comma = lang === "fa" ? "، " : ", ";
  const row = (item: Item) =>
    [...ROW_TEXTS.map((key) => say(item[key])), ...["start_date", "end_date", "issue_date", "date", "url", "email", "phone"].map((key) => String(item[key] ?? ""))]
      .filter(Boolean)
      .join(comma);
  const reach = [basics.contacts?.email, basics.contacts?.phone, say(basics.contacts?.location?.city), ...(basics.contacts?.links ?? []).map((link) => link?.url)];
  const written = (item: Item) => [row(item), say(item.description), ...highlights(item).map((line) => say(line.text))];
  return [
    ...[basics.full_name, basics.headline, basics.summary].map(say),
    ...reach.map((value) => value ?? ""),
    ...LISTS.flatMap((list) => rows(content, list).flatMap(written)),
    ...(content.custom ?? []).flatMap((part) => [say(part.title), ...part.items.flatMap(written)]),
  ].filter(Boolean);
}

/** What a later version of a résumé says that an earlier one did not, and the reverse. */
export function difference(earlier: Content, later: Content, lang: Lang): { added: string[]; gone: string[] } {
  const [before, after] = [lines(earlier, lang), lines(later, lang)];
  return { added: after.filter((line) => !before.includes(line)), gone: before.filter((line) => !after.includes(line)) };
}

/** The résumé with one text added in one language. */
export function withTextAt(content: Content, path: Path, lang: Lang, text: string): Content {
  const next = structuredClone(content);
  let at = next as Record<string | number, unknown>;
  for (const key of path.slice(0, -1)) {
    // rows and lines of an imported résumé can be plain strings
    if (typeof at[key] === "string") at[key] = { [path.at(-1)!]: at[key] };
    at = (at[key] ??= {}) as typeof at;
  }
  at[path.at(-1)!] = withText(at[path.at(-1)!], lang, text);
  return next;
}

export interface PatchStep {
  op: "add" | "remove";
  path: string;
  value?: unknown;
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** JSON Patch between two contents: one step for each section that changed, and for each field of `basics`. */
export function changes(before: Content, after: Content): PatchStep[] {
  const steps: PatchStep[] = [];
  const compare = (from: Record<string, unknown>, to: Record<string, unknown>, path: string) => {
    for (const key of new Set([...Object.keys(from), ...Object.keys(to)])) {
      if (same(from[key], to[key])) continue;
      if (path === "" && key === "basics" && from.basics && to.basics) {
        compare(from.basics as Record<string, unknown>, to.basics as Record<string, unknown>, "/basics");
      } else if (to[key] === undefined) steps.push({ op: "remove", path: `${path}/${key}` });
      else steps.push({ op: "add", path: `${path}/${key}`, value: to[key] });
    }
  };
  compare(before, after, "");
  return steps;
}

export function moved<T>(list: readonly T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return [...list];
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

/** A finding's place ("experience.0.highlights.2", "basics.contacts") → the editor section and row it is about. */
export function place(field: string): { section: string; row?: number; line?: number } {
  const [section = "", row, , line] = field.split(".");
  const at = (part: string | undefined) => (part && /^\d+$/.test(part) ? Number(part) : undefined);
  return { section, row: at(row), line: at(line) };
}

/** Versions are kept at every pause in typing. Shows the last of each ten minutes, and every one not typed by the person. */
export function thinned<T extends { created_at: string; created_by: string }>(versions: readonly T[]): T[] {
  let kept = Number.POSITIVE_INFINITY;
  return versions.filter((version, index) => {
    const time = Date.parse(version.created_at);
    if (index === 0 || version.created_by !== "user" || index === versions.length - 1 || kept - time >= 600_000) {
      kept = time;
      return true;
    }
    return false;
  });
}

export const VERSION_PAGE_SIZE = 25;

/** The API sorts newest first. A deep link always opens the page containing that revision. */
export function versionOffset(latest: number, selected: number | undefined, cursor: string | undefined) {
  const last = Math.min(Math.max(0, latest - 1), 100_000);
  const position = selected === undefined ? Number(cursor || "0") : latest - selected;
  const safe = Number.isSafeInteger(position) && position >= 0 ? Math.min(last, position) : 0;
  return Math.floor(safe / VERSION_PAGE_SIZE) * VERSION_PAGE_SIZE;
}

/** A visitor's proof of work: the first number whose SHA-256 with the challenge starts with enough zeros. */
export async function solve(challenge: string, difficulty: number): Promise<number> {
  const encoder = new TextEncoder();
  for (let nonce = 0; ; nonce++) {
    const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(`${challenge}:${nonce}`)));
    const hex = [...digest.slice(0, Math.ceil(difficulty / 2))].map((byte) => byte.toString(16).padStart(2, "0")).join("");
    if (hex.startsWith("0".repeat(difficulty))) return nonce;
  }
}

/** What the assistant may lean on when it words a text: this résumé's own work, studies and skills, never a contact. */
export function groundsOf(content: Content, lang: Lang): Record<string, unknown> {
  const say = (value: unknown) => said(value as Text, lang);
  const named = (list: ListName, keys: string[]) =>
    rows(content, list)
      .slice(0, 12)
      .map((row) => [...keys.map((key) => say(row[key])), [row.start_date, row.end_date].filter(Boolean).join(" - ")].filter(Boolean).join(", "))
      .filter(Boolean);
  const all = {
    headline: say(content.basics?.headline),
    work: named("experience", ["position", "company"]),
    results: rows(content, "experience")
      .flatMap((row) => highlights(row).map((line) => say(line.text)))
      .filter(Boolean)
      .slice(0, 30),
    projects: named("projects", ["name", "description"]),
    education: named("education", ["degree", "field_of_study", "institution"]),
    skills: named("skills", ["name"]),
  };
  return Object.fromEntries(Object.entries(all).filter(([, value]) => value.length));
}

/** The lines of one entry as one text for the assistant. Each comes back to its own place, with what it is based on. */
export function relined(old: Highlight[], lang: Lang, text: string): Highlight[] {
  const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
  const other: Lang = lang === "fa" ? "en" : "fa";
  const written = old.filter((line) => own(line.text, lang));
  // the other language of a line that is no longer there must not stand beside a different one
  if (lines.length !== written.length) return [...lines.map((line) => ({ text: { [lang]: line } })), ...old.filter((line) => !own(line.text, lang) && own(line.text, other))];
  return old.map((line) => (own(line.text, lang) ? { ...line, text: withText(line.text, lang, lines.shift() ?? "") } : line));
}

/** A digit in any of the three ways they are written here. */
export const NUMBER = /[0-9\u06f0-\u06f9\u0660-\u0669]/;

export interface Ask {
  kind: "result" | "scale" | "team";
  path: Path;
  text: string;
  about: string;
}
const TEAM = /\b(led|manag|coach|mentor|supervis|coordinat)|مدیریت|سرپرست|هدایت|رهبری|هماهنگ/i;
const BUILT = /\b(buil|develop|creat|design|launch|implement)|ساخت|توسعه|طراحی|راه‌اندازی|پیاده‌سازی/i;

/** Lines of the last jobs and projects that name no number, each with the question that fits it. */
export function asked(content: Content, lang: Lang): Ask[] {
  return (["experience", "projects"] as const).flatMap((list) =>
    rows(content, list).flatMap((item, i) => {
      if (i > 3 || item.hidden === true) return [];
      const about = [said(item.position ?? item.name, lang), said(item.company, lang)].filter(Boolean).join(lang === "fa" ? "، " : ", ");
      return highlights(item).flatMap((line, j): Ask[] => {
        const text = own(line.text, lang).trim();
        if (line.hidden || text.length < 10 || NUMBER.test(text)) return [];
        return [{ kind: TEAM.test(text) ? "team" : BUILT.test(text) ? "scale" : "result", path: [list, i, "highlights", j, "text"], text, about }];
      });
    }),
  );
}
