import { toast } from "@resana/ui/toast";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Activity } from "react";
import { expect, it, vi } from "vitest";
import { renderUI } from "@/test/intl";
import { ActionButton, ActionForm } from "./action-form";

vi.mock("@resana/ui/toast", async (load) => ({ ...(await load<object>()), toast: vi.fn() }));

it("keeps a new draft typed while saving and clears it only after its own successful submit", async () => {
  const saved: FormData[] = [];
  let finish!: () => void;
  const pending = new Promise<void>((resolve) => { finish = resolve; });
  const action = async (data: FormData) => {
    saved.push(data);
    if (saved.length === 1) await pending;
    return { ok: true as const };
  };
  render(
    <ActionForm action={action} reset>
      <textarea aria-label="Note" name="note" />
      <button type="submit">Save</button>
    </ActionForm>,
  );
  const note = screen.getByLabelText("Note");
  fireEvent.change(note, { target: { value: "First note" } });
  await act(async () => fireEvent.click(screen.getByText("Save")));
  expect(saved[0]?.get("note")).toBe("First note");
  fireEvent.change(note, { target: { value: "یادداشت دوم" } });
  await act(async () => finish());
  expect(note).toHaveValue("یادداشت دوم");
  await act(async () => fireEvent.click(screen.getByText("Save")));
  expect(saved.map((entry) => entry.get("note"))).toEqual(["First note", "یادداشت دوم"]);
  expect(saved[1]?.get("_idem")).not.toBe(saved[0]?.get("_idem"));
  expect(note).toHaveValue("");
});

it("reports validation errors on standalone actions and retains the retry key until success", async () => {
  vi.mocked(toast).mockClear();
  const action = vi.fn()
    .mockResolvedValueOnce({ ok: false, error: { status: 422, title: "Check this item", fields: { id: "Invalid" } } })
    .mockResolvedValue({ ok: true });
  renderUI(<ActionButton action={action} fields={{ id: "item" }} success="Done">Save</ActionButton>);
  const button = screen.getByRole("button", { name: "Save" });
  await act(async () => fireEvent.click(button));
  expect(toast).toHaveBeenCalledOnce();
  expect(toast).toHaveBeenCalledWith(expect.objectContaining({ tone: "danger", title: "Check this item" }));
  await act(async () => fireEvent.click(button));
  expect(toast).toHaveBeenLastCalledWith({ title: "Done", tone: "success" });
  await act(async () => fireEvent.click(button));
  const keys = action.mock.calls.map(([data]) => (data as FormData).get("_idem"));
  expect(keys).toHaveLength(3);
  expect(keys[0]).toBeTruthy();
  expect(keys[1]).toBe(keys[0]);
  expect(keys[2]).not.toBe(keys[1]);
});

it("resets a successful action only once, including when reset takes precedence over keep", async () => {
  const saved: FormData[] = [];
  const action = async (data: FormData) => {
    saved.push(data);
    return { ok: true as const, data: undefined };
  };
  const editor = (reset: boolean) => (
    <ActionForm action={action} reset={reset} keep aria-label="Entry">
      <input name="title" aria-label="Title" />
      <button type="submit">Save</button>
    </ActionForm>
  );
  const { rerender } = render(editor(false));
  const title = screen.getByLabelText("Title");
  fireEvent.change(title, { target: { value: "اندیشه" } });
  await act(async () => fireEvent.click(screen.getByText("Save")));
  expect(title).toHaveValue("اندیشه");

  rerender(editor(true));
  const resets = vi.fn();
  screen.getByRole("form", { name: "Entry" }).addEventListener("reset", resets);
  await act(async () => fireEvent.click(screen.getByText("Save")));
  expect(saved.map((data) => data.get("title"))).toEqual(["اندیشه", "اندیشه"]);
  expect(title).toHaveValue("");
  expect(resets).toHaveBeenCalledTimes(1);
});

const page = (mode: "visible" | "hidden", action: () => Promise<never>) => (
  <Activity mode={mode}>
    <ActionForm action={action}>
      <input name="title" aria-label="title" />
      <button type="submit">save</button>
    </ActionForm>
  </Activity>
);

it("starts again after a save that led to another page, as Next keeps the page that was left", async () => {
  // a server action that redirects never gives its answer to the form
  let end = (_: never) => {};
  const action = vi.fn(
    () =>
      new Promise<never>((resolve) => {
        end = resolve;
      }),
  );
  const { rerender } = render(page("visible", action));
  fireEvent.change(screen.getByLabelText("title"), { target: { value: "طراح" } });
  await act(async () => fireEvent.click(screen.getByText("save")));
  expect(action).toHaveBeenCalledOnce();
  rerender(page("hidden", action));
  rerender(page("visible", action));
  expect(screen.getByLabelText("title")).toHaveValue("");
  await act(async () => end({ ok: true, data: undefined } as never)); // React holds later updates back until it ends
});

it("keeps what was typed but not sent", () => {
  const action = () => new Promise<never>(() => {});
  const { rerender } = render(page("visible", action));
  fireEvent.change(screen.getByLabelText("title"), { target: { value: "طراح" } });
  rerender(page("hidden", action));
  rerender(page("visible", action));
  expect(screen.getByLabelText("title")).toHaveValue("طراح");
});

it("keeps edits made after submitting a form that redirects", async () => {
  let finish!: (value: never) => void;
  const action = () => new Promise<never>((resolve) => { finish = resolve; });
  const { rerender } = render(page("visible", action));
  fireEvent.change(screen.getByLabelText("title"), { target: { value: "Sent" } });
  await act(async () => fireEvent.click(screen.getByText("save")));
  fireEvent.change(screen.getByLabelText("title"), { target: { value: "Not sent yet" } });
  rerender(page("hidden", action));
  rerender(page("visible", action));
  await act(async () => finish({ ok: true } as never));
  expect(screen.getByLabelText("title")).toHaveValue("Not sent yet");
});

it("keeps what was typed when the API refuses it, and empties the form after a success", async () => {
  const action = vi
    .fn()
    .mockResolvedValueOnce({ ok: false, error: { title: "This address is taken", fields: { title: "taken" } } })
    .mockResolvedValueOnce({ ok: true, data: undefined });
  render(page("visible", action));
  fireEvent.change(screen.getByLabelText("title"), { target: { value: "sara" } });
  await act(async () => fireEvent.click(screen.getByText("save")));
  expect(await screen.findByText("This address is taken")).toBeInTheDocument();
  expect(screen.getByLabelText("title")).toHaveValue("sara");
  await act(async () => fireEvent.click(screen.getByText("save")));
  await waitFor(() => expect(screen.getByLabelText("title")).toHaveValue(""));
});
