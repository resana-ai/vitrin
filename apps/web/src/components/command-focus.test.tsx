import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { CommandField, CommandPalette } from "./command-palette";

it.each(["en", "fa"] as const)("keeps keyboard control after tapping empty results or the backdrop (%s)", async (locale) => {
  const user = userEvent.setup();
  const navigate = vi.fn();
  render(
    <>
      <CommandField locale={locale} copilot={false} />
      <CommandPalette product="vitrin" locale={locale} onNavigate={navigate} />
    </>,
  );
  const trigger = screen.getByRole("button");
  await user.click(trigger);
  const input = screen.getByRole("combobox");
  await user.type(input, "xyz");
  await user.click(screen.getByRole("status"));
  expect(input).toHaveFocus();
  await user.tab();
  expect(screen.getByRole("button", { name: locale === "fa" ? "پاک کردن جست‌وجو" : "Clear search" })).toHaveFocus();
  await user.keyboard("{Escape}");
  expect(trigger).toHaveFocus();
  await user.keyboard("{Enter}");
  await user.click(screen.getByRole("dialog").parentElement!);
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(trigger).toHaveFocus();
  expect(navigate).not.toHaveBeenCalled();
});

it.each(["en", "fa"] as const)("drops the previous page's open search on history navigation (%s)", (locale) => {
  const navigate = vi.fn();
  render(
    <>
      <button type="button">Record</button>
      <CommandField locale={locale} copilot={false} />
      <CommandPalette product="vitrin" locale={locale} links={[{ href: "/account", label: "Profile" }]} onNavigate={navigate} />
    </>,
  );
  const record = screen.getByText("Record");
  record.focus();
  fireEvent.keyDown(record, { key: "k", ctrlKey: true });
  fireEvent.change(screen.getByRole("combobox"), { target: { value: "prof" } });
  fireEvent(window, new PopStateEvent("popstate"));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(record).not.toHaveFocus();
  expect(navigate).not.toHaveBeenCalled();
  const trigger = screen.getByRole("button", { name: locale === "fa" ? "رفتن به یک صفحه…" : "Jump to a page…" });
  fireEvent.click(trigger);
  expect(screen.getByRole("combobox")).toHaveValue("");
  fireEvent.keyDown(screen.getByRole("combobox"), { key: "Escape" });
  expect(trigger).toHaveFocus();
});

it.each(["fa", "en"] as const)("keeps the search and close actions reachable inside the palette (%s)", (locale) => {
  render(
    <>
      <CommandField locale={locale} copilot={false} />
      <CommandPalette product="vitrin" locale={locale} links={[{ href: "/account", label: "Profile" }]} onNavigate={vi.fn()} />
    </>,
  );
  const trigger = screen.getByRole("button");
  trigger.focus();
  fireEvent.click(trigger);
  const input = screen.getByRole("combobox");
  const dismiss = screen.getByRole("button", { name: locale === "fa" ? "بستن جست‌وجو" : "Close search" });
  expect(input).toHaveFocus();
  fireEvent.keyDown(input, { key: "Tab" });
  expect(dismiss).toHaveFocus();
  fireEvent.keyDown(dismiss, { key: "Tab", shiftKey: true });
  expect(input).toHaveFocus();
  fireEvent.click(dismiss);
  expect(trigger).toHaveFocus();
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

it.each(["fa", "en"] as const)("keeps clearing separate from closing and choosing (%s)", (locale) => {
  const markup = renderToStaticMarkup(<CommandField locale={locale} copilot={false} />);
  expect(markup).toMatch(/<button[^>]+disabled/u);
  const navigate = vi.fn();
  const fa = locale === "fa";
  const label = fa ? "پیگیری کارها" : "Track work";
  render(
    <>
      <CommandField locale={locale} copilot={false} />
      <CommandPalette
        product="vitrin"
        locale={locale}
        url="https://core.invalid/copilot"
        links={[{ href: "/local", label }]}
        onNavigate={navigate}
      />
    </>,
  );
  fireEvent.click(screen.getByRole("button"));
  const input = screen.getByRole("combobox");
  expect(input).toHaveAccessibleName(fa ? "نام صفحه را بنویسید…" : "Type a page name…");
  fireEvent.change(input, { target: { value: fa ? "پيگيري‌كارها" : "TrAcK" } });
  expect(screen.getByRole("option", { selected: true })).toHaveTextContent(label);
  const clear = screen.getByRole("button", { name: fa ? "پاک کردن جست‌وجو" : "Clear search" });
  const close = screen.getByRole("button", { name: fa ? "بستن جست‌وجو" : "Close search" });
  fireEvent.keyDown(input, { key: "Tab" });
  expect(clear).toHaveFocus();
  fireEvent.keyDown(clear, { key: "Tab" });
  expect(close).toHaveFocus();
  fireEvent.keyDown(close, { key: "Tab", shiftKey: true });
  expect(clear).toHaveFocus();
  fireEvent.click(clear);
  expect(input).toHaveFocus();
  expect(input).toHaveValue("");
  expect(clear).not.toBeInTheDocument();
  expect(screen.getByRole("option")).toHaveTextContent(label);
  fireEvent.change(input, { target: { value: fa ? "ـ" : "\u0301" } });
  expect(screen.queryByRole("option")).toBeNull();
  fireEvent.keyDown(input, { key: "Enter" });
  expect(screen.getByRole("dialog")).toBeInTheDocument();
  expect(navigate).not.toHaveBeenCalled();
});
