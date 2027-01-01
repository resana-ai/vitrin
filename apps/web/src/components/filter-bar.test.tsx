import { UIProvider } from "@resana/ui/provider";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { Activity } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MESSAGES, renderUI } from "@/test/intl";
import { FilterBar } from "./filter-bar";

const at = vi.hoisted(() => ({ query: "", replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(at.query) }));
vi.mock("@/i18n/navigation", () => ({ usePathname: () => "/list", useRouter: () => ({ replace: at.replace }) }));

const selects = [{ name: "status", label: "وضعیت", options: [{ value: "open", label: "باز" }] }];
const went = () => at.replace.mock.calls.map(([to]) => to as string);

beforeEach(() => {
  vi.useFakeTimers();
  at.query = "";
  at.replace.mockClear();
});
afterEach(() => vi.useRealTimers());

it("searches once, after the person stopped typing, and starts at the first page again", () => {
  at.query = "status=open&cursor=abc";
  renderUI(<FilterBar search="جست‌وجوی نام" selects={selects} />);
  const field = screen.getByRole("searchbox");
  fireEvent.change(field, { target: { value: "طر" } });
  act(() => void vi.advanceTimersByTime(200));
  fireEvent.change(field, { target: { value: "طراح" } });
  act(() => void vi.advanceTimersByTime(200));
  expect(went()).toEqual([]);
  act(() => void vi.advanceTimersByTime(200));
  expect(went().map((to) => Object.fromEntries(new URL(to, "http://x").searchParams))).toEqual([{ status: "open", q: "طراح" }]);
});

it("puts a chosen filter into the address, and takes it out again", () => {
  renderUI(<FilterBar selects={selects} />);
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("وضعیت"), { target: { value: "open" } });
  expect(went()).toEqual(["/list?status=open"]);
});

it("clears what it set and leaves the rest of the address", () => {
  at.query = "q=طراح&status=open&tab=two";
  renderUI(<FilterBar search="جست‌وجوی نام" selects={selects} />);
  expect(screen.getByRole("searchbox")).toHaveValue("طراح");
  fireEvent.click(screen.getByRole("button"));
  expect(went()).toEqual(["/list?tab=two"]);
  expect(screen.getByRole("searchbox")).toHaveValue("");
});

const list = (mode: "visible" | "hidden" = "visible") => (
  <NextIntlClientProvider locale="fa" messages={MESSAGES.fa} timeZone="Asia/Tehran">
    <UIProvider locale="fa">
      <Activity mode={mode}>
        <FilterBar search="جست‌وجوی نام" selects={selects} />
      </Activity>
    </UIProvider>
  </NextIntlClientProvider>
);

it("does not replay the old search when returning to a just-cleared list", () => {
  at.query = "q=طراح&status=open&tab=two&cursor=abc";
  const { rerender } = render(list());
  const field = screen.getByRole("searchbox");
  fireEvent.click(screen.getByRole("button"));
  expect(field).toHaveValue("");
  expect(went()).toEqual(["/list?tab=two"]);

  // The list has reloaded, then Next hides it for a detail page before 350 ms have elapsed.
  at.query = "tab=two";
  rerender(list());
  rerender(list("hidden"));
  rerender(list());
  expect(screen.getByRole("searchbox")).toBe(field);
  expect(field).toHaveValue("");
  act(() => void vi.advanceTimersByTime(1000));
  expect(went()).toEqual(["/list?tab=two"]);
});

it("cancels an unfinished search while away and restores the address on return", () => {
  at.query = "q=design&cursor=abc";
  const { rerender } = render(list());
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "drawing" } });
  rerender(list("hidden"));
  act(() => void vi.advanceTimersByTime(400));
  rerender(list());
  expect(screen.getByRole("searchbox")).toHaveValue("design");
  act(() => void vi.advanceTimersByTime(400));
  expect(went()).toEqual([]);
});

it("follows history changes without letting a pending edit replace the restored search or cursor", () => {
  at.query = "q=design";
  const { rerender } = render(list());
  const field = screen.getByRole("searchbox");
  fireEvent.change(field, { target: { value: "designer" } });
  at.query = "q=نقشه&status=open&cursor=next";
  rerender(list());
  expect(field).toHaveValue("نقشه");
  expect(screen.getByRole("combobox")).toHaveValue("open");
  act(() => void vi.advanceTimersByTime(500));
  at.query = "q=design";
  rerender(list());
  expect(field).toHaveValue("design");
  expect(went()).toEqual([]);
});

it("applies a pending search and a selection together, preserving unrelated parameters", () => {
  at.query = "tab=two&tag=a&tag=b&q=old&cursor=next";
  const { rerender } = render(list());
  const field = screen.getByRole("searchbox");
  fireEvent.change(field, { target: { value: "new term" } });
  act(() => void vi.advanceTimersByTime(300));
  fireEvent.change(screen.getByRole("combobox"), { target: { value: "open" } });
  expect(went()).toEqual(["/list?tab=two&tag=a&tag=b&q=new+term&status=open"]);
  at.query = "tab=two&tag=a&tag=b&q=new+term&status=open";
  rerender(list());
  act(() => void vi.advanceTimersByTime(500));
  expect(field).toHaveValue("new term");
  expect(screen.getByRole("combobox")).toHaveValue("open");
  expect(at.replace).toHaveBeenCalledOnce();
});

it("keeps edits made while the last navigation was loading, including a cleared search", () => {
  at.query = "tab=two&cursor=next";
  const { rerender } = render(list());
  const field = screen.getByRole("searchbox");
  fireEvent.change(field, { target: { value: "old" } });
  act(() => void vi.advanceTimersByTime(350));
  expect(went()).toEqual(["/list?tab=two&q=old"]);

  fireEvent.change(field, { target: { value: "" } });
  at.query = "tab=two&q=old";
  rerender(list());
  expect(field).toHaveValue("");
  act(() => void vi.advanceTimersByTime(350));
  expect(went()).toEqual(["/list?tab=two&q=old", "/list?tab=two"]);
});

it("keeps the chosen filter when typing again before its URL has arrived", () => {
  at.query = "tab=two&cursor=next";
  render(list());
  fireEvent.change(screen.getByRole("combobox"), { target: { value: "open" } });
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "new" } });
  act(() => void vi.advanceTimersByTime(350));
  expect(went()).toEqual(["/list?tab=two&status=open", "/list?tab=two&status=open&q=new"]);
});

it("does not reset the page for text that was undone before the delay", () => {
  at.query = "q=design&cursor=abc";
  render(list());
  const field = screen.getByRole("searchbox");
  fireEvent.change(field, { target: { value: "designer" } });
  fireEvent.change(field, { target: { value: "design" } });
  act(() => void vi.advanceTimersByTime(500));
  expect(went()).toEqual([]);
});

it("clears the typed draft and the active selection without a delayed second navigation", () => {
  at.query = "tab=two&q=old&cursor=abc&status=open";
  render(list());
  const field = screen.getByRole("searchbox");
  fireEvent.change(field, { target: { value: "next" } });
  act(() => void vi.advanceTimersByTime(349));
  fireEvent.click(screen.getByRole("button"));
  expect(field).toHaveValue("");
  expect(screen.getByRole("combobox")).toHaveValue("");
  act(() => void vi.advanceTimersByTime(500));
  expect(went()).toEqual(["/list?tab=two"]);
});

it("leaves the URL search alone when clearing a select-only bar", () => {
  at.query = "q=outside&status=open&cursor=next";
  renderUI(<FilterBar selects={selects} />);
  fireEvent.click(screen.getByRole("button"));
  act(() => void vi.advanceTimersByTime(500));
  expect(went()).toEqual(["/list?q=outside"]);
});
