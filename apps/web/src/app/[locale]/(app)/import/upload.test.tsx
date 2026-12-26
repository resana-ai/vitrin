import { act, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { renderUI } from "@/test/intl";
import { Upload } from "./upload";

const navigate = vi.hoisted(() => vi.fn());
const keep = vi.hoisted(() => vi.fn());
const notify = vi.hoisted(() => vi.fn());
vi.mock("@/lib/mutations", () => ({ saveDraft: keep }));
vi.mock("@resana/ui/toast", async (original) => ({ ...await original<object>(), toast: notify }));
vi.mock("@/i18n/navigation", () => ({
  Link: (props: React.ComponentProps<"a">) => <a {...props} />,
  useRouter: () => ({ push: navigate }),
}));

const request = vi.fn<typeof fetch>();
const id = "6f060232-f344-4277-b4c0-f431a82f8646";
const note = "Designed a reporting tool for 11 departments";
const file = {
  format: "json_resume", title: "", left_out: ["extraSection"],
  content: { basics: { full_name: { en: "Jo Cho" }, headline: { en: "Designer" } } },
};
function choose(name: string) {
  const selected = new File(["test"], name);
  fireEvent.change(document.querySelector<HTMLInputElement>('input[type="file"]')!, { target: { files: [selected] } });
  return selected;
}
const press = (name = "Read it") => act(async () => { fireEvent.click(screen.getByRole("button", { name })); });
const change = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const lastUpload = () => request.mock.calls.at(-1)?.[1]?.body as FormData;
beforeEach(() => {
  vi.stubGlobal("fetch", request.mockReset().mockImplementation(async () => Response.json({ id })));
  navigate.mockReset();
  keep.mockReset();
  notify.mockReset();
});
afterEach(() => vi.unstubAllGlobals());

it("keeps the reviewer on the new method when an earlier résumé scan finishes late", async () => {
  const pending = Promise.withResolvers<Response>();
  request.mockReturnValueOnce(pending.promise);
  renderUI(<Upload />, "en");
  choose("cv.pdf");
  fireEvent.click(screen.getByText("Read it"));
  fireEvent.click(screen.getByText("Text"));
  change("Résumé or work history", note);
  await act(async () => { pending.resolve(Response.json({ id })); });
  expect(screen.getByLabelText("Résumé or work history")).toHaveValue(note);
  expect(navigate).not.toHaveBeenCalled();
});

it("never opens or saves a partial file or a background receipt as an exchange preview", async () => {
  request.mockResolvedValueOnce(Response.json({ ...file, left_out: null }))
    .mockResolvedValueOnce(Response.json({ id }));
  renderUI(<Upload />, "en");
  fireEvent.click(screen.getByText("JSON file"));
  choose("cv.json");
  for (let attempt = 0; attempt < 2; attempt++) {
    await press();
    expect(screen.getByRole("alert")).toHaveTextContent("The file could not be sent");
    expect(screen.queryByText("Keep this résumé")).toBeNull();
  }
  expect(navigate).not.toHaveBeenCalled();
  expect(keep).not.toHaveBeenCalled();
});

it("lets the owner review or abandon a JSON résumé before creating a draft", async () => {
  request.mockImplementation(async () => Response.json(file));
  renderUI(<Upload />, "en");
  fireEvent.click(screen.getByText("JSON file"));
  choose("cv.json");
  await press();
  expect(screen.getByText("extraSection")).toBeVisible();
  expect(screen.getByText("Jo Cho")).toBeVisible();
  expect(screen.getByLabelText("Résumé name")).toHaveValue("My résumé");
  expect(keep).not.toHaveBeenCalled();
  await press("Another file");
  expect(screen.getByText("Read it")).toBeDisabled();
  choose("new.json");
  await press();
  change("Résumé name", "  ");
  expect(screen.getByText("Keep this résumé")).toBeDisabled();
  change("Résumé name", "  Product design  ");
  keep.mockResolvedValueOnce({ ok: false, error: { title: "No remaining drafts" } });
  await press("Keep this résumé");
  expect(keep).toHaveBeenCalledWith("Product design", file.content);
  expect(notify).toHaveBeenCalledWith({ title: "No remaining drafts", tone: "danger" });
  expect(screen.getByLabelText("Résumé name")).toHaveValue("  Product design  ");
});

it("posts only the file for the chosen source and navigates to review", async () => {
  renderUI(<Upload />, "en");
  choose("resume.pdf");
  fireEvent.click(screen.getByText("LinkedIn export"));
  expect(screen.getByText("Read it")).toBeDisabled();
  choose("resume.pdf");
  expect(screen.getByText(/Choose a ZIP file under/)).toBeVisible();
  const archive = choose("LinkedIn.zip");
  await press();
  expect(request).toHaveBeenCalledWith("/api/imports", expect.objectContaining({ method: "POST" }));
  expect(lastUpload().get("file")).toBe(archive);
  expect(lastUpload().get("kind")).toBe("linkedin_export");
  expect(lastUpload().has("text")).toBe(false);
  expect(navigate).toHaveBeenCalledWith("/import/" + id);
});

it("preserves a text draft after a failed request and offers a manual route", async () => {
  request.mockRejectedValueOnce(new Error("offline"));
  renderUI(<Upload />, "en");
  fireEvent.click(screen.getByText("Text"));
  change("Résumé or work history", "Short");
  expect(screen.getByText("Read it")).toBeDisabled();
  change("Résumé or work history", note);
  await press();
  expect(screen.getByRole("link", { name: "Write it by hand" })).toHaveAttribute("href", "/resumes/new");
  expect(screen.getByLabelText("Résumé or work history")).toHaveValue(note);
  await press();
  expect(lastUpload().get("kind")).toBe("text");
  expect(lastUpload().get("text")).toBe(note);
  expect(navigate).toHaveBeenCalledTimes(1);
});

it("clears a file when GitHub is selected and trims the public profile", async () => {
  renderUI(<Upload />, "en");
  choose("resume.pdf");
  fireEvent.click(screen.getByText("GitHub"));
  change("GitHub user name or profile address", "  example-dev  ");
  await press();
  expect(lastUpload().get("kind")).toBe("github");
  expect(lastUpload().get("text")).toBe("example-dev");
  expect(lastUpload().has("file")).toBe(false);
});
