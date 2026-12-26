import { fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { ComponentProps } from "react";
import { expect, it, vi } from "vitest";
import en from "@/i18n/messages/en.json";
import fa from "@/i18n/messages/fa.json";
import { Brand } from "./brand";
import { Pager, param } from "./pager";
import { Disclosure, Facts, Section } from "./parts";
import { ProductGuide } from "./product-guide";
import { Status } from "./status";
import { ViewTabs } from "./view-tabs";

vi.mock("@/i18n/navigation", () => ({ Link: (props: ComponentProps<"a">) => <a {...props} /> }));
vi.mock("next-intl/server", async () => {
  const { createTranslator } = await import("next-intl");
  const { default: messages } = await import("@/i18n/messages/en.json");
  return {
    getLocale: async () => "en",
    getTranslations: async (namespace: "common" | "meta") => createTranslator({ locale: "en", messages, namespace }),
  };
});

it.each(["fa", "en"] as const)("opens the first %s guide step and lets the next expand independently", (locale) => {
  const { container } = render(<ProductGuide fa={locale === "fa"} />);
  const heading = screen.getByRole("heading", { level: 2 });
  expect(heading).toHaveTextContent(locale === "fa" ? /[آ-ی]/ : /[a-z]/i);
  expect(screen.getByRole("link")).toHaveAttribute("href", "/resumes/new");
  const steps = Array.from(container.querySelectorAll("details"));
  expect(steps.length).toBeGreaterThanOrEqual(3);
  expect(steps.filter((step) => step.open)).toEqual([steps[0]]);
  const summary = steps[1]!.querySelector("summary")!;
  fireEvent.click(summary);
  expect(steps[1]!.open).toBe(true);
  expect(steps[0]!.open).toBe(true);
  fireEvent.click(summary);
  expect(steps[1]!.open).toBe(false);
});

it("keeps the organization separate from the product name and does not reuse a previous selection", async () => {
  const { rerender } = render(await Brand({ org: "North Studio" }));
  expect(screen.getByText(en.meta.name)).toBeVisible();
  expect(screen.getByText("North Studio")).toBeVisible();
  rerender(await Brand({}));
  expect(screen.queryByText("North Studio")).toBeNull();
  expect(screen.getByText(en.meta.name)).toBeVisible();
});

it("keeps the selected view addressable, including an unfamiliar view without a named icon", () => {
  const items = [
    { value: "board", href: "?view=board", label: "Personal" },
    { value: "custom-view", href: "?view=custom-view", label: "All" },
  ];
  render(<ViewTabs label="Views" items={items} current="board" />);
  expect(screen.getByRole("navigation", { name: "Views" })).toBeVisible();
  expect(screen.getByRole("link", { current: "page" })).toHaveAttribute("href", "?view=board");
  expect(screen.getByRole("link", { name: "All" })).not.toHaveAttribute("aria-current");
});

it("keeps an editable detail hidden until requested and identifies both the label and its value", () => {
  render(<Section title="Summary" description="Only you" actions={<button>Edit</button>}>
    <Disclosure title="Details" description="Current selection">
      <Facts items={[["Name", "North Studio"], ["Count", 0]]} />
    </Disclosure>
  </Section>);
  const opener = screen.getByText("Details");
  expect(opener.closest("details")).not.toHaveAttribute("open");
  fireEvent.click(opener);
  expect(screen.getByRole("button", { name: "Edit" })).toBeVisible();
  expect(screen.getAllByRole("term").map((term) => term.textContent)).toEqual(["Name", "Count"]);
  expect(screen.getAllByRole("definition").map((value) => value.textContent)).toEqual(["North Studio", "0"]);
});

it("labels known and unfamiliar states in a Persian view", () => {
  render(<NextIntlClientProvider locale="fa" messages={fa} timeZone="UTC">
    <Status value="uploaded" />
    <Status value="future_status" />
  </NextIntlClientProvider>);
  expect(screen.getByText(fa.status.uploaded)).toBeVisible();
  expect(screen.getByText("future_status")).toBeVisible();
});

it("reads the first supplied filter only, treating an empty string as no filter", () => {
  expect(param({ q: ["rain", "sun"] }, "q")).toBe("rain");
  expect(param({ q: "" }, "q")).toBeUndefined();
  expect(param({}, "q")).toBeUndefined();
});

it("preserves repeatable filters while switching cursors and returning to the first page", async () => {
  const path = "/shares";
  const params = { cursor: "old", tag: ["first", "second"], q: "A & B", other: undefined };
  const { unmount } = render(await Pager({ path, params, next: "after=s" }));
  const links = screen.getAllByRole("link");
  const filtered = path + "?tag=first&tag=second&q=A+%26+B";
  expect(links[0]).toHaveAttribute("href", filtered);
  expect(links.at(-1)).toHaveAttribute("href", filtered + "&cursor=after%3Ds");
  unmount();
  const last = render(await Pager({ path, params: { cursor: "last" } }));
  expect(screen.getByRole("link")).toHaveAttribute("href", path);
  last.unmount();
  render(await Pager({ path, params: {}, next: "start" }));
  expect(screen.getByRole("link")).toHaveAttribute("href", path + "?cursor=start");
  expect(await Pager({ path, params: {}, next: null })).toBeNull();
});
