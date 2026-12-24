/** What could be shortened or left out when a résumé runs over a page. Rules only; the person decides on each. */
import { type Content, highlights, type Item, type Lang, NUMBER, rows, said } from "./resume";

export interface Hint {
  id: string;
  kind: "references" | "old" | "further" | "many" | "long";
  /** The entry it is about, as the person named it. */
  about: string;
  /** The line itself, for a hint about one line. */
  line?: string;
  years?: number;
  words?: number;
  /** Where it stands in the editor: `experience-2`. */
  at?: string;
  /** Takes it off the page and keeps it in the résumé. Without this the person shortens it by hand. */
  hide?: (content: Content) => Content;
}

const LONG = 30;
const ENOUGH = 5;
const RECENT = 3;
const OLD_YEARS = 10;

const wordsOf = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;
const year = (value: unknown) => Number(/^\d{4}/.exec(String(value ?? ""))?.[0] ?? 0);

/** Hides one line of a job, or all of them. */
const hideLines = (row: number, line?: number) => (content: Content): Content => ({
  ...content,
  experience: rows(content, "experience").map((item, i) => (i === row ? { ...item, highlights: highlights(item).map((h, j) => (line === undefined || j === line ? { ...h, hidden: true } : h)) } : item)),
});

/** Ordered by how little the reader misses. `today` is given so that a test does not depend on the date. */
export function shorter(content: Content, lang: Lang, today: Date): Hint[] {
  const found: Hint[] = [];
  const off = content.design?.hidden ?? [];
  const shown = (item: Item) => item.hidden !== true;
  if (rows(content, "references").some(shown) && !off.includes("references")) {
    found.push({
      id: "references",
      kind: "references",
      about: "",
      hide: (c) => ({ ...c, design: { ...c.design, hidden: [...new Set([...(c.design?.hidden ?? []), "references"])] } }),
    });
  }
  if (off.includes("experience")) return found;
  rows(content, "experience")
    .map((item, row) => ({ item, row }))
    .filter(({ item }) => shown(item))
    .forEach(({ item, row }, place) => {
      const about = [said(item.position, lang), said(item.company, lang)].filter(Boolean).join(lang === "fa" ? "، " : ", ");
      const at = `experience-${row}`;
      const lines = highlights(item)
        .map((line, j) => ({ hidden: line.hidden, j, text: said(line.text, lang) }))
        .filter(({ hidden, text }) => !hidden && text);
      if (!lines.length) return;
      const ended = year(item.end_date);
      // dates in the Persian calendar would look very old
      const years = ended > 1900 ? today.getFullYear() - ended : 0;
      if (years >= OLD_YEARS || place >= RECENT) {
        found.push({ id: `old:${row}`, kind: years >= OLD_YEARS ? "old" : "further", about, years, at, hide: hideLines(row) });
        return;
      }
      for (const { j, text } of lines.slice(ENOUGH)) {
        if (!NUMBER.test(text)) found.push({ id: `many:${row}:${j}`, kind: "many", about, line: text, at, hide: hideLines(row, j) });
      }
      for (const { j, text } of lines) {
        const words = wordsOf(text);
        if (words > LONG) found.push({ id: `long:${row}:${j}`, kind: "long", about, line: text, words, at });
      }
    });
  return found;
}
