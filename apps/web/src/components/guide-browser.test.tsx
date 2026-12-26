import { fireEvent, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { features } from "@/lib/features";
import { renderUI } from "@/test/intl";
import { chapters } from "./feature-chapters";
import GuideArt from "./guide-art";
import { GuideBrowser } from "./guide-browser";

vi.mock("@/i18n/navigation", () => ({ Link: (props: React.ComponentProps<"a">) => <a {...props} /> }));

const [first, second] = features(true);
const show = () => renderUI(<GuideBrowser title="راهنما" description="گام به گام" />);
const field = () => screen.getByRole("searchbox");
const steps = () => within(document.getElementById("instructions")!);

it("shows how each part works and leads to it", () => {
  show();
  expect(steps().getByText(first.instructions)).toBeInTheDocument();
  fireEvent.click(within(document.getElementById("guide-steps")!).getByRole("button", { name: second.label }));
  expect(steps().getByText(second.instructions)).toBeInTheDocument();
  expect(steps().getByRole("link")).toHaveAttribute("href", second.href);
});

it("finds a part whatever letters the keyboard has", () => {
  show();
  Element.prototype.scrollIntoView = vi.fn();
  fireEvent.keyDown(document.body, { key: "/" });
  expect(field()).toHaveFocus();
  fireEvent.change(field(), { target: { value: second.label.replaceAll("ی", "ي").replaceAll("ک", "ك") } });
  fireEvent.keyDown(field(), { key: "Enter" });
  expect(steps().getByText(second.instructions)).toBeInTheDocument();
  const article = screen.getByRole("article", { name: second.label });
  expect(article).toHaveFocus();
  fireEvent.keyDown(article, { key: "Escape" });
  expect(field()).toHaveFocus();
  expect(field()).not.toHaveValue("");
  fireEvent.keyDown(field(), { key: "Escape" });
  expect(field()).toHaveValue("");
});

it("lists the long guides too, each at its own address", () => {
  show();
  const last = chapters[chapters.length - 1]!;
  fireEvent.change(field(), { target: { value: last.fa } });
  const results = within(document.querySelector<HTMLElement>(".guide-browser aside")!);
  expect(results.getByRole("link", { name: last.fa })).toHaveAttribute(
    "href", `/reference/index.html?lang=fa&section=handbook&item=${last.id}`,
  );
  fireEvent.change(field(), { target: { value: "چیزی که نیست" } });
  expect(screen.getByRole("status")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "پاک کردن" }));
  expect(field()).toHaveValue("");
});

it.each(["fa", "en"] as const)("keeps the numbered illustration, instructions and topic controls aligned in %s", (locale) => {
  Element.prototype.scrollIntoView = vi.fn();
  const topics = features(locale === "fa");
  renderUI(<GuideBrowser title="Guide" description="Steps" />, locale);
  const pin = (index: number) => document.querySelector<HTMLButtonElement>(`button[data-pin="${index}"]`)!;
  const topic = (index: number) => document.getElementById(`topic-${index}`)!;
  const verify = (index: number) => {
    const guide = topics[index]!;
    expect(pin(index)).toHaveTextContent((index + 1).toLocaleString(locale));
    expect(pin(index)).toHaveAttribute("aria-pressed", "true");
    expect(topic(index)).toHaveAttribute("aria-pressed", "true");
    expect(steps().getByText(guide.instructions)).toBeInTheDocument();
    expect(steps().getByRole("link")).toHaveAttribute("href", guide.href);
  };
  verify(0);
  fireEvent.click(pin(1));
  verify(1);
  const article = screen.getByRole("article", { name: topics[1].label });
  expect(article).toHaveFocus();
  expect(article).toHaveAccessibleDescription(topics[1].instructions);
  fireEvent.keyDown(steps().getByRole("link"), { key: "Escape" });
  expect(pin(1)).toHaveFocus();
  fireEvent.click(topic(topics.length - 1));
  verify(topics.length - 1);
  fireEvent.click(pin(topics.length - 2));
  verify(topics.length - 2);
  fireEvent.click(topic(0));
  verify(0);
});

it.each(["fa", "en"] as const)("gives every resource pin the same named destination as its text link in %s", (locale) => {
  renderUI(<GuideArt locale={locale} />, locale);
  const links = within(screen.getByRole("list")).getAllByRole("link");
  expect(links).toHaveLength(3);
  const map = screen.getByRole("region");
  for (const textLink of links) {
    const number = textLink.querySelector("span")!.textContent;
    const label = textLink.textContent!.slice(number!.length);
    const pin = within(map).getByRole("link", { name: `${number} · ${label}` });
    expect(pin).toHaveAttribute("href", textLink.getAttribute("href"));
    expect(pin.tabIndex).toBe(0);
  }
});

it("respects menu and dialog focus when slash is pressed", () => {
  renderUI(<><GuideBrowser title="Guide" description="Steps" /><div role="dialog" aria-label="Assistant"><button type="button">Open</button></div></>);
  const dialogButton = screen.getByRole("button", { name: "Open" });
  dialogButton.focus();
  fireEvent.keyDown(dialogButton, { key: "/" });
  expect(dialogButton).toHaveFocus();
});
