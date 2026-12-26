import { render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { expect, it, vi } from "vitest";
import { ViewTabs } from "./view-tabs";

vi.mock("@/i18n/navigation", () => ({ Link: (props: ComponentProps<"a">) => <a {...props} /> }));

it.each(["en", "fa"] as const)("keeps résumé and trash views visible with named links in %s", (lang) => {
  const values = ["mine", "trash"];
  const labels = lang === "en"
    ? ["My résumés", "Trash"]
    : ["رزومه‌های من", "سطل زباله"];
  const items = values.map((value, i) => ({ value, label: labels[i]!, href: `/view?tab=${value}` }));
  render(<ViewTabs label="Views" items={items} current="trash" />);
  expect(screen.getByRole("navigation").classList.contains("flex-wrap")).toBe(true);
  expect(screen.getAllByRole("link")).toHaveLength(items.length);
  for (const { label, value, href } of items) {
    const link = screen.getByRole("link", { name: label });
    expect(link.getAttribute("href")).toBe(href);
    expect(link.getAttribute("aria-current")).toBe(value === "trash" ? "page" : null);
    const icon = link.querySelector("svg");
    expect(icon?.getAttribute("aria-hidden")).toBe("true");
    if (value === "trash") expect(icon?.getAttribute("class")).toContain("trash");
  }
  const facts = ["confirmed", "pending", "rejected", "glossary"].map((value) => ({ value, label: value, href: `/facts/${value}` }));
  render(<ViewTabs label="Facts" items={facts} current="confirmed" />);
  for (const [index, word] of ["check", "hourglass", "circle-x", "book-open"].entries()) {
    const icon = screen.getByRole("link", { name: facts[index]!.label }).querySelector("svg");
    expect(icon?.getAttribute("class")).toContain(word);
  }
});
