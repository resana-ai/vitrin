import { act, fireEvent, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { MESSAGES, renderUI } from "@/test/intl";
import { LetterText } from "./letter-text";

const save = vi.hoisted(() => vi.fn());
const said = vi.hoisted(() => vi.fn());
vi.mock("@/lib/mutations", () => ({ saveLetter: save }));
vi.mock("@resana/ui/toast", async (real) => ({ ...(await real<object>()), toast: said }));

const id = "9b4594de-1ca7-4f43-96bc-66f8ad120d51";
const original = "I built a reporting tool.";
const draft = "I built a reporting tool for analysts.";
const canLeave = () => window.dispatchEvent(new Event("beforeunload", { cancelable: true }));
const edit = (value: string) => fireEvent.change(screen.getByRole("textbox"), { target: { value } });
const press = (name: string) => act(async () => void fireEvent.click(screen.getByRole("button", { name })));
const show = (locale: "en" | "fa" = "en") => {
  renderUI(<LetterText id={id} content={original} language="en" facts={{}} />, locale);
  return MESSAGES[locale].letters;
};

beforeEach(() => {
  save.mockReset();
  said.mockReset();
});

it.each(["lost response", "empty receipt", "wrong letter", "stale text"])("keeps a draft and blocks a stale PDF after a %s", async (reason) => {
  const t = show();
  expect(canLeave()).toBe(true);
  expect(screen.getByRole("link", { name: t.pdf })).toHaveAttribute("href", `/api/letters/${id}`);
  edit(draft);
  if (reason === "lost response") save.mockRejectedValueOnce(new Error("interrupted"));
  else if (reason === "empty receipt") save.mockResolvedValueOnce({ ok: true, data: {} });
  else if (reason === "wrong letter") save.mockResolvedValueOnce({ ok: true, data: { id: "different", content: draft } });
  else save.mockResolvedValueOnce({ ok: true, data: { id, content: original } });
  await press(t.save);
  expect(screen.getByRole("alert")).toHaveTextContent(t.unconfirmed);
  expect(screen.getByRole("textbox")).toHaveValue(draft);
  expect(screen.queryByRole("link", { name: t.pdf })).toBeNull();
  expect(said).not.toHaveBeenCalled();
  expect(save).toHaveBeenCalledOnce();
  edit(original);
  expect(canLeave()).toBe(false);
  expect(screen.queryByRole("link", { name: t.pdf })).toBeNull();
  save.mockResolvedValueOnce({ ok: true, data: { id, content: original } });
  await press(t.save);
  expect(save).toHaveBeenCalledTimes(2);
  expect(screen.getByRole("link", { name: t.pdf })).toBeVisible();
  expect(canLeave()).toBe(true);
});

it("leaves a rejected letter editable and displays the server's explanation", async () => {
  const t = show();
  edit(draft);
  save.mockResolvedValueOnce({ ok: false, error: { status: 422, title: "Please shorten the letter" } });
  await press(t.save);
  expect(screen.getByRole("alert")).toHaveTextContent("Please shorten the letter");
  expect(screen.getByRole("button", { name: t.save })).toBeEnabled();
  expect(screen.getByRole("textbox")).toHaveValue(draft);
  expect(screen.queryByRole("link", { name: t.pdf })).toBeNull();
  expect(said).not.toHaveBeenCalled();
});

it.each(["en", "fa"] as const)("reports exactly which text was saved if the user keeps typing (%s)", async (locale) => {
  const t = show(locale);
  let finish!: () => void;
  save.mockImplementationOnce(() => new Promise((resolve) => {
    finish = () => resolve({ ok: true, data: { id, content: draft } });
  }));
  edit(draft);
  await press(t.save);
  expect(save.mock.calls[0]?.[0].get("content")).toBe(draft);
  edit(original);
  expect(screen.queryByRole("link", { name: t.pdf })).toBeNull();
  const latest = "I built a reporting tool for 65 analysts.";
  edit(latest);
  await act(async () => finish());
  expect(screen.getByRole("textbox")).toHaveValue(latest);
  expect(said).toHaveBeenCalledExactlyOnceWith({ title: t.earlierSaved, tone: "info" });
  expect(screen.queryByRole("link", { name: t.pdf })).toBeNull();
  expect(canLeave()).toBe(false);
  save.mockResolvedValueOnce({ ok: true, data: { id, content: latest } });
  await press(t.save);
  expect(save.mock.calls[1]?.[0].get("content")).toBe(latest);
  expect(said).toHaveBeenLastCalledWith({ title: t.saved, tone: "success" });
  expect(screen.getByRole("link", { name: t.pdf })).toBeVisible();
  expect(canLeave()).toBe(true);
});
