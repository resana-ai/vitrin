import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { CommandField, CommandPalette, openCommandMenu } from "./command-palette";
import { playbooks } from "./copilot-review";

const links = [
  { href: "/a", label: "Alpha" },
  { href: "/b", label: "Beta" },
  { href: "/b", label: "Beta again" },
];
const menu = (more: Partial<Parameters<typeof CommandPalette>[0]> = {}) => {
  const onNavigate = vi.fn();
  render(<CommandPalette product="vitrin" locale="en" links={links} onNavigate={onNavigate} {...more} />);
  act(() => openCommandMenu());
  return onNavigate;
};
const field = () => screen.getByRole("combobox");
const type = (value: string) => fireEvent.change(field(), { target: { value } });
const press = (key: string) => fireEvent.keyDown(field(), { key });
const chosen = () => screen.getByRole("option", { selected: true }).textContent;

afterEach(() => vi.restoreAllMocks());

it("opens and closes with the keyboard, and gives the focus back", () => {
  render(
    <>
      <button>before</button>
      <CommandPalette product="vitrin" locale="fa" links={links} />
    </>,
  );
  screen.getByText("before").focus();
  fireEvent.keyDown(window, { key: "k", ctrlKey: true });
  expect(field()).toHaveFocus();
  expect(screen.getByRole("dialog")).toHaveAttribute("dir", "rtl");
  fireEvent.keyDown(window, { key: "Escape" });
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(screen.getByText("before")).toHaveFocus();
});

it("moves around the ends of the list and goes to the chosen page", () => {
  const onNavigate = menu();
  expect(chosen()).toContain("Alpha");
  press("ArrowUp");
  expect(chosen()).toContain("Beta");
  press("ArrowDown");
  press("ArrowDown");
  press("Enter");
  expect(onNavigate).toHaveBeenCalledWith("/b");
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

it("finds a page by its name and says when there is none", () => {
  const onNavigate = menu();
  expect(screen.getAllByRole("option")).toHaveLength(2);
  type("nothing like this");
  expect(screen.queryByRole("option")).not.toBeInTheDocument();
  press("Enter");
  expect(onNavigate).not.toHaveBeenCalled();
  type("alp");
  fireEvent.click(screen.getByRole("option"));
  expect(onNavigate).toHaveBeenCalledWith("/a");
});

it("opens only a named workflow in Core, never what was typed", () => {
  const open = vi.spyOn(window, "open").mockReturnValue(null);
  menu({ url: "https://core.example/copilot", org: "org_1" });
  type("my salary is 40 million");
  press("Enter");
  expect(open).not.toHaveBeenCalled();
  type(playbooks[0].en);
  press("Enter");
  expect(open).toHaveBeenCalledWith(`https://core.example/copilot?org=org_1&lang=en&playbook=${playbooks[0].id}`, "_blank", "noopener,noreferrer");
});

it("offers no workflow without a workspace", () => {
  menu({ url: "https://core.example/copilot", org: null });
  expect(screen.queryByText(playbooks[0].en)).not.toBeInTheDocument();
});

it.each([{ compact: true }, { short: true }, { copilot: true, product: "vitrin" }])("the field in the top bar opens it: %o", (props) => {
  render(
    <>
      <CommandField locale="fa" copilot={false} {...props} />
      <CommandPalette product="vitrin" locale="fa" links={links} />
    </>,
  );
  // the short button is drawn on narrow screens only
  fireEvent.click(screen.getByRole("button", { hidden: true }));
  expect(screen.getByRole("dialog")).toBeInTheDocument();
});

it("does not launch an action while a text input method handles Enter", () => {
  const open = vi.spyOn(window, "open").mockReturnValue(null);
  const navigate = menu({ url: "https://core.example/copilot", org: "org_1" });
  type(playbooks[0].en);
  fireEvent.keyDown(field(), { key: "Enter", isComposing: true });
  fireEvent.keyDown(field(), { key: "Enter", keyCode: 229 });
  fireEvent.keyDown(field(), { key: "Escape", isComposing: true });
  expect(field()).toHaveFocus();
  expect(open).not.toHaveBeenCalled();
  expect(navigate).not.toHaveBeenCalled();
});

it.each(["dialog", "alertdialog", "menu"])("keeps the shortcut out of an active %s", (role) => {
  render(
    <>
      <div role={role} aria-label="Task"><button type="button">In progress</button></div>
      <CommandPalette product="vitrin" locale="fa" links={links} />
    </>,
  );
  const control = screen.getByText("In progress");
  control.focus();
  fireEvent.keyDown(control, { key: "k", ctrlKey: true });
  fireEvent.keyDown(control, { key: "k", metaKey: true });
  expect(screen.queryByRole("combobox")).toBeNull();
  expect(control).toHaveFocus();
});

it("returns to the button after a tap without a focus event", () => {
  render(
    <>
      <button type="button">Previous control</button>
      <CommandField locale="en" copilot />
      <CommandPalette product="vitrin" locale="en" links={links} />
    </>,
  );
  screen.getByText("Previous control").focus();
  const trigger = screen.getByRole("button", { name: "Find a workflow or a page…" });
  fireEvent.click(trigger);
  expect(field()).toHaveFocus();
  press("Escape");
  expect(trigger).toHaveFocus();
});

it("stops rotating workflow names after a reduced-motion preference change", () => {
  vi.useFakeTimers();
  const motion = Object.assign(new EventTarget(), { matches: false });
  vi.spyOn(window, "matchMedia").mockReturnValue(motion as unknown as MediaQueryList);
  const view = render(<CommandField locale="en" product="vitrin" copilot />);
  try {
    const current = () => view.container.querySelector(".ai-ticker")!.textContent;
    const first = current();
    act(() => { vi.advanceTimersByTime(4200); });
    expect(current()).not.toBe(first);
    const second = current();
    motion.matches = true;
    motion.dispatchEvent(new Event("change"));
    act(() => { vi.advanceTimersByTime(4200); });
    expect(current()).toBe(second);
    motion.matches = false;
    motion.dispatchEvent(new Event("change"));
    act(() => { vi.advanceTimersByTime(4200); });
    expect(current()).not.toBe(second);
  } finally {
    view.unmount();
    vi.useRealTimers();
  }
});

it.each(["fa", "en"] as const)("offers the current section first on a Persian keyboard (%s)", (locale) => {
  const open = vi.spyOn(window, "open").mockReturnValue(null);
  render(
    <>
      <button>Previous field</button>
      <CommandPalette product="vitrin" locale={locale}
        pathname={`/${locale}/letters/PRIVATE-ID?q=PRIVATE-QUERY`}
        url="https://core.example/copilot" org="org_1" />
    </>,
  );
  const trigger = screen.getByText("Previous field");
  trigger.focus();
  const shortcut = { code: "KeyK", key: "ن", ctrlKey: true };
  fireEvent.keyDown(window, { ...shortcut, altKey: true });
  expect(screen.queryByRole("dialog")).toBeNull();
  fireEvent.keyDown(window, shortcut);
  expect(field()).toHaveFocus();
  expect(chosen()).toContain(playbooks.find((plan) => plan.id === "job_search")![locale]);
  press("Enter");
  expect(open).toHaveBeenCalledExactlyOnceWith(
    `https://core.example/copilot?org=org_1&lang=${locale}&playbook=job_search`,
    "_blank", "noopener,noreferrer",
  );
  expect(trigger).toHaveFocus();
});

it.each([["رزومه‌های کاری", "رزومه هاي كاري"], ["Résumé", "resume"]])("finds %s across keyboard variants", (label, query) => {
  const go = menu({ links: [{ label, href: "/found" }] });
  type(query);
  expect(chosen()).toContain(label);
  press("Enter");
  expect(go).toHaveBeenCalledWith("/found");
});
