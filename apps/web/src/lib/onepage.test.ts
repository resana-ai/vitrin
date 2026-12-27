import { expect, it } from "vitest";
import { shorter } from "./onepage";
import { highlights, rows } from "./resume";

const today = new Date("2026-06-01");
const line = (en: string, more = {}) => ({ text: { en }, ...more });

it("says nothing about a short and recent résumé", () => {
  expect(shorter({ experience: [{ position: "Designer", start_date: "2024", highlights: [line("Led the redesign")] }] }, "en", today)).toEqual([]);
});

it("offers to leave out references and the details of old work, and keeps them in the résumé", () => {
  const content = {
    references: [{ name: "Ali" }],
    experience: [
      { position: "Designer", company: "Rahkar", start_date: "2024", highlights: [line("Led the redesign")] },
      { position: "Clerk", company: "Post", start_date: "2009", end_date: "2012-03", highlights: [line("Sorted letters")] },
    ],
  };
  const [first, second, ...rest] = shorter(content, "en", today);
  expect(rest).toEqual([]);
  expect(first?.hide?.(content).design?.hidden).toEqual(["references"]);
  expect([second?.kind, second?.about, second?.years]).toEqual(["old", "Clerk, Post", 14]);
  const after = second!.hide!(content);
  expect(highlights(rows(after, "experience")[1]!)).toEqual([line("Sorted letters", { hidden: true })]);
  expect(shorter(after, "en", today).map((hint) => hint.kind)).toEqual(["references"]);
});

it("points at lines beyond the fifth without a number, and at long ones", () => {
  const long = Array.from({ length: 31 }, () => "word").join(" ");
  const lines = ["one", "two", "three", "four", long, "Grew sales by ۲۰ percent", "Answered e-mail"].map((text) => line(text));
  const found = shorter({ experience: [{ position: "Seller", start_date: "2024", highlights: lines }] }, "en", today);
  expect(found.map(({ kind, line: text, words }) => [kind, text, words])).toEqual([
    ["many", "Answered e-mail", undefined],
    ["long", long, 31],
  ]);
  expect(found[1]?.hide).toBeUndefined();
});
