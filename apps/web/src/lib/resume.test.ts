import { expect, it } from "vitest";
import { factDates, factFields, factNote, factTitle } from "./facts";
import { formatter } from "./format";
import { changes, type Content, difference, highlights, moved, noText, own, place, rows, said, solve, thinned, untranslated, versionOffset, withText, withTextAt } from "./resume";

it("keeps the two languages apart, and falls back only where the résumé is shown", () => {
  expect(own({ fa: "تهران" }, "en")).toBe("");
  expect(said({ fa: "تهران" }, "en")).toBe("تهران");
  expect([own("Tehran", "fa"), own("Tehran", "en"), said(null, "fa")]).toEqual(["", "Tehran", ""]);
  expect(withText("Tehran", "fa", "تهران")).toEqual({ en: "Tehran", fa: "تهران" });
  expect(withText(undefined, "en", "Shiraz")).toEqual({ en: "Shiraz" });
});

it("saves only what changed, field by field in the personal details", () => {
  const before: Content = { basics: { full_name: { fa: "نگار" }, headline: { fa: "طراح" } }, skills: [{ name: "Figma" }], projects: [] };
  const after: Content = { basics: { full_name: { fa: "نگار صادقی" } }, skills: [{ name: "Figma" }], languages: [{ language: "English" }], projects: [] };
  expect(changes(before, after)).toEqual([
    { op: "add", path: "/basics/full_name", value: { fa: "نگار صادقی" } },
    { op: "remove", path: "/basics/headline" },
    { op: "add", path: "/languages", value: [{ language: "English" }] },
  ]);
  expect(changes(before, structuredClone(before))).toEqual([]);
  expect(changes({}, { basics: { summary: "x" } })).toEqual([{ op: "add", path: "/basics", value: { summary: "x" } }]);
});

it("reads lists and lines written as plain strings", () => {
  expect(rows({ skills: ["Python"] as never }, "skills")).toEqual([{ name: "Python" }]);
  expect(rows({}, "skills")).toEqual([]);
  expect(highlights({ highlights: ["یک", { text: "دو" }] })).toEqual([{ text: "یک" }, { text: "دو" }]);
});

it("moves rows inside the list only", () => {
  expect(moved([1, 2, 3], 0, 2)).toEqual([2, 3, 1]);
  expect(moved([1, 2, 3], 0, -1)).toEqual([1, 2, 3]);
});

it("finds the place a finding is about", () => {
  expect(place("experience.0.highlights.2")).toEqual({ section: "experience", row: 0, line: 2 });
  expect(place("basics.contacts")).toEqual({ section: "basics", row: undefined, line: undefined });
});

it("opens a linked revision older than the first 200, even if a stale cursor remains", () => {
  expect(versionOffset(234, 2, "50")).toBe(225);
  expect(versionOffset(234, 210, "50")).toBe(0);
  expect(versionOffset(234, 209, undefined)).toBe(25);
  expect(versionOffset(234, undefined, "25")).toBe(25);
  expect(versionOffset(234, undefined, "250")).toBe(225);
  expect(versionOffset(234, undefined, "-10")).toBe(0);
  expect(versionOffset(234, undefined, "xyz")).toBe(0);
});

it("shows one version for each ten minutes of typing, and every other kind", () => {
  const at = (minute: number, created_by = "user") => ({ created_at: new Date(Date.UTC(2026, 0, 1, 10, minute)).toISOString(), created_by });
  const versions = [at(30), at(28), at(25, "restore"), at(24), at(10), at(9), at(0)];
  expect(thinned(versions)).toEqual([at(30), at(25, "restore"), at(10), at(0)]);
});

it("solves the sender's puzzle", async () => {
  const nonce = await solve("abc", 2);
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`abc:${nonce}`)));
  expect(digest[0]).toBe(0);
});

it("writes résumé dates in the calendar and digits of the language", () => {
  expect(formatter("fa").month("2022-06")).toBe("خرداد ۱۴۰۱");
  expect(formatter("en").month("2022-06")).toBe("June 2022");
  expect(formatter("fa").month("1401-03")).toBe("خرداد ۱۴۰۱");
  expect([formatter("fa").month("2016"), formatter("fa").month("تا امروز"), formatter("fa").month(null)]).toEqual(["۲۰۱۶", "تا امروز", ""]);
});

it("names a fact in one line", () => {
  const job = { type: "employment", payload: { title: { fa: "طراح محصول" }, company: "کیف پول همراه", start_date: "2020-07", highlights: ["یک", { fa: "دو" }] } } as never;
  expect(factTitle(job)).toBe("طراح محصول، کیف پول همراه");
  expect(factNote(job)).toBe("یک دو");
  expect(factDates(job)).toEqual(["2020-07", ""]);
  expect(factFields("something-new")).toEqual(["name"]);
});

const persian = {
  basics: { full_name: { fa: "سارا" }, contacts: { email: "sara@example.com", location: { city: { fa: "تهران" } } } },
  experience: [{ position: { fa: "طراح" }, start_date: "2020-07", highlights: ["مسیر ثبت‌نام را ساختم"] }],
};

it("knows what is written in one language only, and puts a translation in its place", () => {
  expect(noText(persian, "en")).toBe(true);
  expect(noText(persian, "fa")).toBe(false);
  expect(noText({}, "en")).toBe(false);
  expect(untranslated(persian, "en").map(({ text }) => text)).toEqual(["سارا", "تهران", "طراح", "مسیر ثبت‌نام را ساختم"]);
  const line = untranslated(persian, "en").at(-1)!;
  const next = withTextAt(persian, line.path, "en", "Built the sign-up flow");
  expect(next.experience?.[0]?.highlights).toEqual([{ text: { fa: "مسیر ثبت‌نام را ساختم", en: "Built the sign-up flow" } }]);
  expect(untranslated(next, "en")).toHaveLength(3);
  expect(persian.experience[0]!.highlights).toEqual(["مسیر ثبت‌نام را ساختم"]);
});

it("says what changed between two versions", () => {
  const later = { ...persian, basics: { ...persian.basics, headline: { fa: "طراح محصول" } }, experience: [{ position: { fa: "طراح ارشد" }, start_date: "2020-07" }] };
  expect(difference(persian, later, "fa")).toEqual({ added: ["طراح محصول", "طراح ارشد، 2020-07"], gone: ["طراح، 2020-07", "مسیر ثبت‌نام را ساختم"] });
  expect(difference(persian, persian, "fa")).toEqual({ added: [], gone: [] });
});
