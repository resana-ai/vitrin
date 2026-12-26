import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Activity } from "react";
import { expect, it, vi } from "vitest";
import { ActionForm } from "./action-form";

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
