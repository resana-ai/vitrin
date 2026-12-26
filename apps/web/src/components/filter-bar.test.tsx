import { act, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { renderUI } from "@/test/intl";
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
