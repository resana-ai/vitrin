import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { chosenTemplates, type Design, type Preview } from "@/lib/design";
import type { Content } from "@/lib/resume";
import { MESSAGES, renderUI } from "@/test/intl";
import { DesignPanel } from "./design-panel";
import { Photos } from "./photos";

const fit = vi.hoisted(() => vi.fn());
const notify = vi.hoisted(() => vi.fn());
vi.mock("@/lib/mutations", () => ({ fitResume: fit }));
vi.mock("@resana/ui/toast", async (original) => ({ ...await original<object>(), toast: notify }));

const base: Design = {
  template: "classic", accent: "#171717", font: "vazirmatn", text_size: 100,
  spacing: 100, margin: 20, paper: "A4", photo: false, photo_shape: "round",
  qr: false, icons: false, levels: "words", page_numbers: false,
  order: [], hidden: [], titles: {},
};
const drawing: Preview = {
  design: base, count: 2, can_fit: true, text: "", pages: [],
  sections: [
    { name: "skills", title: "Skills", hidden: false },
    { name: "experience", title: "Experience", hidden: false },
  ],
};
const sizes = { text_size: 94, spacing: 90, margin: 15 };
const request = vi.fn<typeof fetch>();
function mount(ready = true, preview: Preview | null = drawing) {
  const initial = { basics: { full_name: { en: "Jamie" } }, design: { titles: { skills: { fa: "مهارت" } } } } as Content;
  function Desk() {
    const [content, change] = useState<Content>(initial);
    return <>
      <DesignPanel id="draft" content={content} lang="en" design={base} preview={preview} ready={ready} change={change} />
      <output data-testid="current">{JSON.stringify(content)}</output>
    </>;
  }
  return renderUI(<Desk />, "en");
}
function content(): Content {
  return JSON.parse(screen.getByTestId("current").textContent ?? "null");
}
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const choose = (file = "photo.png") =>
  fireEvent.change(document.querySelector<HTMLInputElement>('input[type="file"]')!, {
    target: { files: [new File(["portrait"], file, { type: "image/png" })] },
  });

beforeEach(() => {
  request.mockReset().mockImplementation(async () => Response.json([]));
  vi.stubGlobal("fetch", request);
  notify.mockReset();
  fit.mockReset().mockResolvedValue({ ok: true, data: sizes });
});
afterEach(() => vi.unstubAllGlobals());

it("keeps the new portrait and merges the remaining gallery when the first list arrives late", async () => {
  const list = Promise.withResolvers<Response>();
  request.mockReturnValueOnce(list.promise).mockResolvedValueOnce(Response.json({ id: "new" }));
  mount();
  await act(async () => { choose(); });
  expect(content().basics?.photo).toBe("new");
  await act(async () => { list.resolve(Response.json([{ id: "prior" }])); });
  const pictures = screen.getAllByRole("button", { name: /^Photo \d/ });
  expect(pictures).toHaveLength(2);
  expect(pictures[0]).toHaveAttribute("aria-pressed", "true");
  expect(within(pictures[0]!).getByRole("presentation")).toHaveAttribute("src", "/api/photos/new");
  expect(request.mock.calls[1]?.[1]?.method).toBe("POST");
  expect((request.mock.calls[1]?.[1]?.body as FormData).get("file")).toBeInstanceOf(File);
});

it("discards a fitting recommendation if margins have changed since the request", async () => {
  const pending = Promise.withResolvers<unknown>();
  fit.mockReturnValueOnce(pending.promise);
  mount();
  click("Find the right size");
  fireEvent.change(screen.getByLabelText("Margins"), { target: { value: "27" } });
  await act(async () => { pending.resolve({ ok: true, data: sizes }); });
  expect(screen.queryByText("Use these sizes")).toBeNull();
  expect(content().design?.margin).toBe(27);
});

it("shows an unavailable gallery as a retryable state instead of an empty library", async () => {
  request.mockResolvedValueOnce(Response.json({ status: 503 }, { status: 503 }))
    .mockResolvedValueOnce(Response.json([null]))
    .mockResolvedValueOnce(Response.json([{ id: "current" }]));
  mount();
  expect(await screen.findByRole("alert")).toHaveTextContent("Your photo library could not load");
  click("Try again");
  await screen.findByRole("alert");
  click("Try again");
  expect(await screen.findByRole("button", { name: "Photo 1" })).toHaveAttribute("aria-pressed", "false");
  expect(screen.queryByRole("alert")).toBeNull();
  expect(content().basics?.photo).toBeUndefined();
});

it("deduplicates a portrait present in both upload and list responses", async () => {
  const list = Promise.withResolvers<Response>();
  request.mockReturnValueOnce(list.promise).mockResolvedValueOnce(Response.json({ id: "shared" }));
  mount();
  await act(async () => { choose(); });
  await act(async () => { list.resolve(Response.json([{ id: "shared" }])); });
  expect(screen.getAllByRole("button", { name: /^Photo \d/ })).toHaveLength(1);
  expect(screen.getByRole("button", { name: "Photo 1" })).toHaveAttribute("aria-pressed", "true");
});

it("keeps the user’s choice through rejected files and failed uploads", async () => {
  request.mockResolvedValueOnce(Response.json([{ id: "original" }]))
    .mockRejectedValueOnce(new TypeError("offline"))
    .mockResolvedValueOnce(Response.json({ code: "STALE_FACT" }, { status: 409 }))
    .mockResolvedValueOnce(new Response("not a photo"));
  mount();
  fireEvent.click(await screen.findByLabelText("Photo 1"));
  choose("notes.txt");
  expect(request).toHaveBeenCalledTimes(1);
  expect(notify).toHaveBeenCalledWith(expect.objectContaining({ title: expect.stringContaining("under 8 MB") }));
  for (const title of ["not saved", "This fact has changed", "not saved"]) {
    await act(async () => { choose(); });
    expect(notify).toHaveBeenLastCalledWith(expect.objectContaining({ title: expect.stringContaining(title), tone: "danger" }));
    expect(content().basics?.photo).toBe("original");
  }
});

it.each(["fa", "en"] as const)("returns to the correct photo after dismissing deletion (%s)", async (locale) => {
  const user = userEvent.setup();
  const choosePhoto = vi.fn();
  request.mockResolvedValueOnce(Response.json([{ id: "one" }, { id: "two" }]));
  renderUI(
    <Photos chosen="one" shown shape="round" onChoose={choosePhoto} onShow={vi.fn()} onShape={vi.fn()} />,
    locale,
  );
  const controls = await screen.findAllByRole("button", { name: locale === "fa" ? /^حذف عکس / : /^Delete photo / });
  expect(controls).toHaveLength(2);
  const second = controls[1]!;
  second.focus();
  await user.keyboard("{Enter}");
  const cancel = screen.getByRole("button", { name: MESSAGES[locale].common.cancel });
  expect(cancel).toHaveFocus();
  await user.keyboard("{Escape}");
  await waitFor(() => expect(second).toHaveFocus());
  await user.click(controls[0]!);
  await user.click(screen.getByRole("button", { name: MESSAGES[locale].common.cancel }));
  await waitFor(() => expect(controls[0]).toHaveFocus());
  expect(screen.queryByRole("alertdialog")).toBeNull();
  expect(request).toHaveBeenCalledTimes(1);
  expect(choosePhoto).not.toHaveBeenCalled();
});

it("lets the owner hide, crop and cancel deletion before deleting the selected portrait", async () => {
  request.mockResolvedValueOnce(Response.json([{ id: "first" }, { id: "second" }]))
    .mockRejectedValueOnce(new TypeError("offline"))
    .mockResolvedValue(new Response(null, { status: 204 }));
  mount();
  fireEvent.click(await screen.findByLabelText("Photo 2"));
  fireEvent.click(screen.getByText("Square"));
  expect(content().design).toMatchObject({ photo_shape: "square", photo: true });
  fireEvent.click(screen.getByRole("switch", { name: /Show the photo/ }));
  expect(content().design?.photo).toBe(false);
  click("Delete photo 1");
  click("Cancel");
  expect(request).toHaveBeenCalledTimes(1);
  click("Delete photo 1");
  await act(async () => { click("Delete the photo"); });
  expect(screen.getByLabelText("Photo 2")).toHaveAttribute("aria-pressed", "true");
  expect(notify).toHaveBeenCalledWith(expect.objectContaining({ tone: "danger" }));
  for (const id of ["first", "second"]) {
    click("Delete photo 1");
    await act(async () => { click("Delete the photo"); });
    expect(request).toHaveBeenLastCalledWith(`/api/photos/${id}`, { method: "DELETE" });
    expect(content().basics?.photo).toBe(id === "first" ? "second" : undefined);
  }
  expect(screen.queryByText("Square")).toBeNull();
  expect(content().basics?.full_name).toEqual({ en: "Jamie" });
});

it("tries a fit without changing text or margins until the recommendation is accepted", async () => {
  fit.mockResolvedValueOnce({ ok: false, error: { title: "Drawing unavailable" } });
  mount();
  await act(async () => { click("Find the right size"); });
  expect(notify).toHaveBeenCalledWith({ title: "Drawing unavailable", tone: "danger" });
  await act(async () => { click("Find the right size"); });
  expect(fit).toHaveBeenCalledWith("draft", "en");
  click("No");
  expect(content().design?.text_size).toBeUndefined();
  await act(async () => { click("Find the right size"); });
  click("Use these sizes");
  expect(content().design).toMatchObject(sizes);
  expect(content().basics?.full_name).toEqual({ en: "Jamie" });
});

it("disables measurement while the draft is unsaved", async () => {
  await act(async () => { mount(false); });
  expect(screen.getByText("Find the right size").closest("button")).toBeDisabled();
});

it("switches templates without dropping titles, ordering or visibility choices", async () => {
  await act(async () => { mount(); });
  fireEvent.change(screen.getByLabelText("Title of Skills"), { target: { value: "Technical strengths" } });
  click("Move Skills down");
  expect(content().design?.order).toEqual(["experience", "skills"]);
  click("Move Skills up");
  click("Hide Experience");
  expect(content().design?.hidden).toEqual(["experience"]);
  click("Show Experience");
  expect(content().design?.hidden).toEqual([]);
  fireEvent.change(screen.getByLabelText("Another colour"), { target: { value: "#806030" } });
  expect(content().design?.accent).toBe("#806030");
  click("Two columns");
  const gallery = within(screen.getByRole("radiogroup", { name: "Résumé design" }));
  const options = gallery.getAllByRole("radio");
  expect(options).toHaveLength(chosenTemplates("twoColumns", false).length);
  fireEvent.click(options[0]!);
  expect(content().design).toMatchObject({
    template: chosenTemplates("twoColumns", false)[0], order: ["skills", "experience"],
    titles: { skills: { fa: "مهارت", en: "Technical strengths" } },
  });
  expect(content().design?.accent).toBeUndefined();
  fireEvent.click(screen.getByRole("switch", { name: /One-column designs only/ }));
  expect(gallery.queryAllByRole("radio")).toHaveLength(0);
  click("Simple");
  expect(gallery.getAllByRole("radio")).toHaveLength(chosenTemplates("simple", true).length);
});

it("edits appearance controls and restores defaults without changing the résumé", async () => {
  await act(async () => { mount(true, null); });
  expect(screen.queryByText("Find the right size")).toBeNull();
  fireEvent.click(screen.getByText("Sora"));
  fireEvent.click(screen.getByText("Letter"));
  fireEvent.click(screen.getByText("Bars"));
  for (const name of [/Page numbers/, /Show icons/, /QR code/]) {
    fireEvent.click(screen.getByRole("switch", { name }));
  }
  for (const [label, value] of [["Text size", "95"], ["Spacing", "76"], ["Margins", "21"]] as const) {
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  }
  const color = screen.getByLabelText("Another colour").closest("fieldset")!;
  fireEvent.click(within(color).getAllByRole("button")[2]!);
  expect(content().design).toMatchObject({
    paper: "Letter", levels: "bars", font: "sora", page_numbers: true, qr: true,
    icons: true, text_size: 95, spacing: 76, margin: 21, accent: "#0f766e",
  });
  click("Back to this design’s own settings");
  expect(content().design).toEqual({ template: "classic" });
  expect(content().basics?.full_name).toEqual({ en: "Jamie" });
});

it("cancels the outstanding list request on exit", async () => {
  const list = Promise.withResolvers<Response>();
  request.mockReturnValueOnce(list.promise);
  const { unmount } = mount();
  const signal = request.mock.calls[0]?.[1]?.signal;
  expect(signal?.aborted).toBe(false);
  unmount();
  expect(signal?.aborted).toBe(true);
  await act(async () => { list.resolve(Response.json([{ id: "late" }])); });
  expect(notify).not.toHaveBeenCalled();
});
