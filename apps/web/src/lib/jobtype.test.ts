import { expect, it } from "vitest";
import { pointsFor } from "./jobtype";
import { asked } from "./resume";

const content = {
  basics: { contacts: { links: [{ url: "https://example.com" }] } },
  experience: [
    {
      position: { en: "Developer" },
      company: { en: "Rahkar" },
      highlights: [{ text: { en: "Built the payment service" } }, { text: { en: "Led the mobile team" } }, { text: { en: "Cut costs by 20 percent" } }, { text: { en: "Answered customers every day" }, hidden: true }],
    },
  ],
};

it("looks for what one kind of work asks for and says what is met", () => {
  expect(pointsFor(content, "software").map(({ name, met }) => [name, met])).toEqual([["projects", false], ["skills", false], ["portfolio", true], ["numbers", false]]);
  expect(pointsFor(content, "management")[0]).toEqual({ name: "team", met: true, at: "section-experience" });
});

it("asks only about shown lines without a number, with a fitting question", () => {
  expect(asked(content, "en").map(({ kind, text, about }) => [kind, text, about])).toEqual([
    ["scale", "Built the payment service", "Developer, Rahkar"],
    ["team", "Led the mobile team", "Developer, Rahkar"],
  ]);
  expect(asked(content, "fa")).toEqual([]);
});
