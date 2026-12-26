import { render, within } from "@testing-library/react";
import { expect, it } from "vitest";

import { chapters } from "./feature-chapters";
import { ManualLinks } from "./manual-links";

it.each(["en", "fa"] as const)("links every %s guide to a stable, local feature page", (lang) => {
  const { container } = render(<ManualLinks fa={lang === "fa"} />);
  const targets = [...container.querySelectorAll<HTMLAnchorElement>("a")];
  const base = "/reference/guide.html?lang=" + lang + "#";
  for (const id of ["ai", "tools", "kubernetes", "ansible", "docker", "connections"]) {
    expect(targets.some((item) => item.getAttribute("href") === base + id)).toBe(true);
  }
  const pages = container.querySelector("details")!;
  pages.open = true;
  const links = within(pages).getAllByRole("link");
  for (const row of chapters) {
    const target = links.find((a) => a.getAttribute("href") === base + "guide/" + row.id);
    expect(target?.textContent).toContain(row[lang]);
    expect(target?.querySelector('[aria-hidden="true"]')).toBeTruthy();
  }
  expect(new Set(targets.map((a) => a.href)).size).toBe(targets.length);
});
