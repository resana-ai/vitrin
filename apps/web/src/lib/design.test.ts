import { existsSync } from "node:fs";
import { expect, it } from "vitest";
import en from "../i18n/messages/en.json";
import fa from "../i18n/messages/fa.json";
import { chosenTemplates, KINDS, TEMPLATES, withTemplate } from "./design";
import { changes, groundsOf, relined, said, texts } from "./resume";

it("keeps the person's choices about the contents when the design changes, and lets the design bring its own look", () => {
  const before = { template: "classic", accent: "#0f766e", text_size: 90, photo: true, order: ["skills"], hidden: ["awards"], paper: "Letter" } as const;
  expect(withTemplate({ ...before, order: [...before.order], hidden: [...before.hidden] }, "timeline")).toEqual({
    template: "timeline",
    photo: true,
    order: ["skills"],
    hidden: ["awards"],
    paper: "Letter",
  });
  expect(withTemplate(undefined, "modern")).toEqual({ template: "modern" });
});

it("saves the design with the résumé and offers every section for translation", () => {
  const content = {
    awards: [{ title: { fa: "جایزهٔ طراحی" } }],
    custom: [{ id: "a1", title: { fa: "سخنرانی‌ها" }, items: [{ title: { fa: "طراحی برای همه" }, highlights: [{ text: { fa: "یک خط" } }] }] }],
  };
  expect(changes(content, { ...content, design: { template: "modern" } })).toEqual([{ op: "add", path: "/design", value: { template: "modern" } }]);
  const found = texts(content).filter(({ value }) => said(value, "fa"));
  expect(found.map(({ path }) => path.join("/"))).toEqual(["awards/0/title", "custom/0/title", "custom/0/items/0/title", "custom/0/items/0/highlights/0/text"]);
});

it("puts refined lines back in their places and never pairs a new line with an old translation", () => {
  const old = [{ text: { fa: "یک", en: "One" }, fact_refs: ["f1"] }, { text: { en: "Only English" } }, { text: { fa: "دو" } }];
  expect(relined(old, "fa", "یک بهتر\nدو بهتر")).toEqual([{ text: { fa: "یک بهتر", en: "One" }, fact_refs: ["f1"] }, { text: { en: "Only English" } }, { text: { fa: "دو بهتر" } }]);
  expect(relined(old, "fa", "یک و دو")).toEqual([{ text: { fa: "یک و دو" } }, { text: { en: "Only English" } }]);
});

it("gives the assistant the work and never a way to reach the person", () => {
  const grounds = groundsOf(
    { basics: { full_name: "Negar", headline: "Designer", contacts: { email: "negar@example.com", phone: "0912" } }, experience: [{ position: "Designer", company: "Rahkar", start_date: "2021" }], references: [{ name: "Ali" }] },
    "en",
  );
  expect(grounds).toEqual({ headline: "Designer", work: ["Designer, Rahkar, 2021"] });
});

it("gives every design a name and a picture in both languages, and a group", () => {
  expect(TEMPLATES.length).toBe(24);
  for (const name of TEMPLATES) {
    expect(fa.design.templates[name]).toBeTruthy();
    expect(en.design.templates[name]).toBeTruthy();
    for (const lang of ["fa", "en"]) expect(existsSync(`public/designs/${name}-${lang}.webp`), `${name}-${lang}`).toBe(true);
  }
  expect(KINDS.flatMap((kind) => chosenTemplates(kind, false)).sort()).toEqual([...TEMPLATES].sort());
  for (const kind of KINDS) expect(chosenTemplates(kind, false).length).toBeGreaterThan(1);
  expect(chosenTemplates("twoColumns", true)).toEqual([]);
});
