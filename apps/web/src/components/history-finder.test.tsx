import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import type { HistoryAnswer } from "@/lib/find-history";
import { renderUI } from "@/test/intl";
import { HistoryFinder } from "./history-finder";

const find = vi.hoisted(() => vi.fn());
vi.mock("@/lib/find-history", () => ({ findHistory: find }));
vi.mock("@/i18n/navigation", () => ({ Link: (props: React.ComponentProps<"a">) => <a {...props} /> }));

beforeEach(() => { find.mockReset(); });

const row = (title: string, id: number) => ({ id: String(id), title, date: "2026-04-12", href: "/facts?view=pending#fact-" + id });

it("searches only the requested facts, keeps the deep link when paging and resets on clear", async () => {
  const user = userEvent.setup();
  const first = { total: 11, items: Array.from({ length: 10 }, (_, i) => row("Research " + i, i)) };
  find.mockResolvedValueOnce(first).mockResolvedValueOnce({ total: 11, items: [row("Research interviews", 10)] }).mockResolvedValueOnce(first);
  renderUI(<HistoryFinder kind="facts" state="pending" fa={false} />, "en");
  await user.click(screen.getByText("Search this list"));
  const field = screen.getByRole("searchbox");
  await user.type(field, "Research{Enter}");
  expect(find).toHaveBeenLastCalledWith("facts", "pending", "Research", 0, undefined);
  expect(screen.getByRole("status")).toHaveTextContent("1–10 of 11");
  expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();
  await user.click(screen.getByRole("button", { name: "Next" }));
  expect(find).toHaveBeenLastCalledWith("facts", "pending", "Research", 10, undefined);
  expect(screen.getByRole("link", { name: /Research interviews/ })).toHaveAttribute("href", "/facts?view=pending#fact-10");
  expect(screen.getByRole("status")).toHaveTextContent("11–11 of 11");
  expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
  await user.click(screen.getByRole("button", { name: "Previous" }));
  expect(screen.getAllByRole("link")).toHaveLength(10);
  await user.click(screen.getByRole("button", { name: "Clear" }));
  expect(field).toHaveFocus();
  expect(field).toHaveValue("");
  expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
  expect(screen.queryByRole("link")).not.toBeInTheDocument();
  expect(find).toHaveBeenCalledTimes(3);
});

it("does not replace a newer search with a late response for different text", async () => {
  const user = userEvent.setup();
  let finish!: (result: HistoryAnswer) => void;
  find.mockReturnValueOnce(new Promise<HistoryAnswer>((resolve) => { finish = resolve; }))
    .mockResolvedValueOnce({ total: 0, items: [] });
  renderUI(<HistoryFinder kind="letters" fa={false} />, "en");
  await user.click(screen.getByText("Search all letters"));
  const field = screen.getByRole("searchbox");
  await user.type(field, "Data{Enter}");
  expect(screen.getByRole("button", { name: "Search" })).toBeDisabled();
  await user.type(field, " science{Enter}");
  expect(find).toHaveBeenLastCalledWith("letters", null, "Data science", 0, undefined);
  await act(async () => finish({ total: 1, items: [row("Stale draft", 3)] }));
  expect(screen.getByRole("status")).toHaveTextContent("No matches");
  expect(screen.queryByRole("link")).not.toBeInTheDocument();
});

it("constrains empty export searches to selected filters and rejects a backwards range", async () => {
  const user = userEvent.setup();
  find.mockResolvedValue({ total: 0, items: [] });
  renderUI(<HistoryFinder kind="exports" fa={false} />, "en");
  await user.click(screen.getByText("Search all exports"));
  const submit = screen.getByRole("button", { name: "Search" });
  expect(submit).toBeDisabled();
  await user.selectOptions(screen.getByRole("combobox", { name: /Language/ }), "fa");
  expect(screen.getByRole("searchbox")).not.toBeRequired();
  await user.click(submit);
  expect(find).toHaveBeenLastCalledWith("exports", null, "", 0, { language: "fa", from_date: null, to_date: null });
  // Pick two real days in the same visible Jalali month. No fixed clock or holiday data.
  const day = async (label: string, index: number) => {
    await user.click(screen.getByLabelText(label));
    const grid = await screen.findByRole("grid");
    const cell = grid.querySelectorAll<HTMLButtonElement>("button[data-iso]")[index]!;
    const iso = cell.dataset.iso;
    await user.click(cell);
    await waitFor(() => expect(screen.queryByRole("grid")).not.toBeInTheDocument());
    return iso;
  };
  const from = await day("From", 8);
  await day("Through", 4);
  expect(screen.getByRole("alert")).toHaveTextContent("on or after");
  expect(submit).toBeDisabled();
  expect(find).toHaveBeenCalledTimes(1);
  const through = await day("Through", 11);
  await user.click(submit);
  expect(find).toHaveBeenLastCalledWith("exports", null, "", 0, { language: "fa", from_date: from, to_date: through });
  await user.click(screen.getByRole("button", { name: "Clear" }));
  expect(screen.getByRole("combobox")).toHaveValue("");
  expect(submit).toBeDisabled();
});

it("explains a connection failure and a denied retry in Persian without exposing private records", async () => {
  const user = userEvent.setup();
  find.mockRejectedValueOnce(new Error("internal service detail")).mockResolvedValueOnce({ error: "denied" });
  renderUI(<HistoryFinder kind="shares" fa />);
  await user.click(screen.getByText("جست‌وجو در همهٔ پیوندها"));
  const search = screen.getByRole("search");
  fireEvent.change(within(search).getByRole("searchbox"), { target: { value: "پژوهش" } });
  const submit = within(search).getByRole("button", { name: "جست‌وجو" });
  await user.click(submit);
  expect(screen.getByRole("status")).toHaveTextContent("دوباره تلاش کنید");
  await user.click(submit);
  expect(screen.getByRole("status")).toHaveTextContent("به این سوابق دسترسی ندارید");
  expect(screen.queryByText(/internal service detail/)).not.toBeInTheDocument();
  expect(screen.queryByRole("link")).not.toBeInTheDocument();
});
