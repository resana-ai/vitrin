import { fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import type { Content } from "@/lib/resume";
import { renderUI } from "@/test/intl";
import { Check } from "./check";
import { Shorter } from "./shorter";

const analyze = vi.hoisted(() => vi.fn());
vi.mock("@/lib/mutations", () => ({ analyzeResume: analyze }));
vi.mock("@/i18n/navigation", () => ({ Link: (props: React.ComponentProps<"a">) => <a {...props} /> }));
beforeEach(() => { analyze.mockReset(); });

const clean = { score: 100, category_scores: { contact_completeness: 100, bullet_impact: null }, findings: [] };
const profile: Content = { basics: { summary: { en: "I improve library search." } }, projects: [{ name: { en: "Library map" } }] };

it("waits for a saved revision and lets the person repeat a failed check", async () => {
  const user = userEvent.setup();
  const write = vi.fn();
  analyze.mockResolvedValueOnce({ ok: false, error: { title: "Temporarily unavailable" } })
    .mockResolvedValueOnce({ ok: true, data: clean });
  const view = (ready: boolean) => <Check id="saved" content={profile} ready={ready} onWrite={write} />;
  const { unmount } = renderUI(view(false), "en");
  expect(analyze).not.toHaveBeenCalled();
  unmount();
  renderUI(view(true), "en");
  expect(await screen.findByText("Temporarily unavailable")).toBeVisible();
  expect(analyze).toHaveBeenCalledWith("saved");
  await user.click(screen.getByRole("button", { name: "Check again" }));
  expect(await screen.findByText("Nothing left to fix.")).toBeVisible();
  expect(screen.getByRole("link", { name: "How is this calculated?" })).toHaveAttribute("href", "/scoring");
  expect(screen.getAllByRole("progressbar")).toHaveLength(1);
  expect(analyze).toHaveBeenCalledTimes(2);
  expect(write).not.toHaveBeenCalled();
});

it("returns to the exact work row or to its section if that row has since gone", async () => {
  const user = userEvent.setup();
  const write = vi.fn();
  analyze.mockResolvedValueOnce({ ok: true, data: {
    ...clean, score: 75,
    findings: [
      { severity: "medium", type: "invalid_date_format", field: "experience.1.end_date" },
      { severity: "low", type: "other", field: "experience.2.highlights.1" },
      { severity: "high", type: "missing_contact", field: "basics.contacts" },
    ],
  } }).mockResolvedValueOnce({ ok: true, data: clean });
  renderUI(<><section id="experience-1" /><Check id="main" content={profile} ready onWrite={write} /></>, "en");
  await user.click(await screen.findByRole("button", { name: "Work 2" }));
  expect(write).toHaveBeenLastCalledWith("experience-1");
  await user.click(screen.getByRole("button", { name: "Work 3 line 2" }));
  expect(write).toHaveBeenLastCalledWith("section-experience");
  await user.click(screen.getByRole("button", { name: "About you" }));
  expect(write).toHaveBeenLastCalledWith("section-basics");
  await user.click(screen.getByRole("button", { name: "Check again" }));
  expect(await screen.findByText("Nothing left to fix.")).toBeVisible();
  expect(screen.queryByRole("button", { name: "Work 2" })).toBeNull();
});

it("changes the suggested sections by job and never offers a completed point as missing", async () => {
  const user = userEvent.setup();
  const write = vi.fn();
  analyze.mockResolvedValue({ ok: true, data: clean });
  renderUI(<Check id="main" content={profile} ready onWrite={write} />, "en");
  const role = await screen.findByRole("combobox");
  await user.selectOptions(role, "design");
  expect(screen.getAllByText("It is in your résumé")).toHaveLength(2);
  expect(screen.queryByRole("button", { name: "Go to Projects" })).toBeNull();
  await user.click(screen.getByRole("button", { name: "Go to A link to your work" }));
  expect(write).toHaveBeenLastCalledWith("section-basics");
  await user.selectOptions(role, "academic");
  expect(screen.queryByText("A link to your work")).toBeNull();
  await user.click(screen.getByRole("button", { name: "Go to Publications" }));
  expect(write).toHaveBeenLastCalledWith("section-more");
  expect(analyze).toHaveBeenCalledOnce();
});

const line = "I worked with our local library team to map demand across three neighbourhoods, then built a more accessible way to find a nearby reading room with available seats and a quiet desk.";
const long: Content = {
  ...profile, references: [{ name: { en: "Library team" } }],
  experience: [{ position: { en: "Designer" }, highlights: [{ text: { en: line } }] }],
};

it("offers no cuts on one page and only hides references after the person chooses to", () => {
  const change = vi.fn();
  const write = vi.fn();
  const hints = (pages: number) => <Shorter content={long} lang="en" pages={pages} change={change} onWrite={write} />;
  const { unmount } = renderUI(hints(1), "en");
  expect(screen.queryByRole("button")).toBeNull();
  unmount();
  renderUI(hints(2), "en");
  expect(change).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Take it off the page" }));
  const apply = change.mock.calls[0]![0] as (input: Content) => Content;
  const next = apply({ ...long, design: { hidden: ["skills"] } });
  expect(next.design?.hidden).toEqual(["skills", "references"]);
  expect(next.references).toEqual(long.references);
  expect(next.experience).toEqual(long.experience);
  expect(write).not.toHaveBeenCalled();
});

it("allows a manual shorten or dismissal without an automatic edit", async () => {
  const user = userEvent.setup();
  const change = vi.fn();
  const write = vi.fn();
  renderUI(<Shorter content={long} lang="en" pages={2} change={change} onWrite={write} />, "en");
  const suggestion = within(screen.getByText(line).closest("li")!);
  await user.click(suggestion.getByRole("button", { name: "Shorten it" }));
  expect(write).toHaveBeenCalledWith("experience-0");
  await user.click(suggestion.getByRole("button", { name: "Keep it" }));
  expect(screen.queryByText(line)).toBeNull();
  await user.click(screen.getByRole("button", { name: "Keep it" }));
  expect(screen.queryByRole("list")).toBeNull();
  expect(change).not.toHaveBeenCalled();
});
