import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { AiDraftFor, sanitizeAssist } from "../ai";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function setup(lang: "fa" | "en" = "en") {
  let complete: (response: Response) => void;
  const delayed = new Promise<Response>((resolve) => { complete = resolve; });
  const requests = vi.fn((_url: string, _init?: RequestInit) => delayed);
  vi.stubGlobal("fetch", requests);
  const { unmount } = render(
    <form>
      <input name="comment" aria-label="Other" disabled defaultValue="left out" />
      <fieldset>
        <textarea name="body" aria-label="Reply" defaultValue="Mine" maxLength={8} />
      </fieldset>
      <AiDraftFor target="body" product="fori" surface="inbox_reply" label="Draft" locale={lang} />
      <button type="button">Next</button>
    </form>,
  );
  const field = screen.getByRole("textbox", { name: "Reply" }) as HTMLTextAreaElement;
  const button = screen.getByRole("button", { name: "Draft" });
  const finish = (draft = "A draft") => act(async () => {
    complete(Response.json({ draft }));
    await delayed;
  });
  return { field, button, requests, finish, unmount };
}

it("keeps the original if one more character would split the draft", async () => {
  const { field, button, finish } = setup();
  fireEvent.click(button);
  await finish("1234567🙂");
  expect(field.value).toBe("Mine");
  expect(screen.getByText(/too long/)).toBeTruthy();
  expect(sanitizeAssist({ draft: "x".repeat(4001) })).toBeNull();
});

it("accepts an exact fit, omits disabled inputs and leaves focus where the user moved it", async () => {
  const { field, button, requests, finish } = setup();
  fireEvent.click(button);
  const other = screen.getByRole("button", { name: "Next" });
  other.focus();
  await finish("123456🙂");
  expect(field.value).toBe("123456🙂");
  expect(document.activeElement).toBe(other);
  expect(requests.mock.calls[0]?.[1]?.body).not.toContain("left out");
});

it("does not start for a disabled fieldset, read-only control or unfinished composition", () => {
  const { field, button, requests } = setup();
  const group = field.closest("fieldset")!;
  group.disabled = true;
  fireEvent.click(button);
  group.disabled = false;
  field.readOnly = true;
  fireEvent.click(button);
  field.readOnly = false;
  fireEvent.compositionStart(field);
  fireEvent.click(button);
  expect(screen.getByText(/Finish typing/)).toBeTruthy();
  expect(requests).not.toHaveBeenCalled();
});

it.each(["change", "ime", "reset", "disabled", "shorter"])("preserves edits after %s", async (state) => {
  const { field, button, finish } = setup("fa");
  fireEvent.click(button);
  if (state === "change") fireEvent.input(field, { target: { value: "تازه" } });
  if (state === "ime") fireEvent.compositionStart(field);
  if (state === "reset") fireEvent.reset(field.form!);
  if (state === "disabled") field.disabled = true;
  if (state === "shorter") field.maxLength = 4;
  await finish();
  expect(field.value).toBe(state === "change" ? "تازه" : "Mine");
  expect(screen.getByText(/حفظ شد|قابل ویرایش/)).toBeTruthy();
});

it.each(["Escape", "button", "unmount"])("ignores a late answer after %s cancellation", async (via) => {
  const { field, button, finish, requests, unmount } = setup();
  button.focus();
  fireEvent.click(button);
  expect(button.textContent).toContain("Cancel");
  if (via === "unmount") unmount();
  else if (via === "button") fireEvent.click(button);
  else fireEvent.keyDown(button, { key: "Escape" });
  expect(requests.mock.calls[0]?.[1]?.signal?.aborted).toBe(true);
  await finish();
  expect(field.value).toBe("Mine");
  if (via !== "unmount") expect(document.activeElement).toBe(button);
});
