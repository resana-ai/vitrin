import { act, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { renderUI, MESSAGES } from "@/test/intl";
import { LinkSettings, ShareForm } from "./share-form";
import { MailForm } from "./mail-form";

const api = vi.hoisted(() => ({
  changeLink: vi.fn(), shareResume: vi.fn(), sendMail: vi.fn(), draftMail: vi.fn(),
}));
const notify = vi.hoisted(() => vi.fn());
vi.mock("@/lib/mutations", () => api);
vi.mock("@resana/ui/toast", async (original) => ({ ...await original<object>(), toast: notify }));
vi.mock("@/i18n/navigation", () => ({
  Link: (props: React.ComponentProps<"a">) => <a {...props} />,
  useRouter: () => ({ refresh: vi.fn() }),
}));
const request = vi.fn<typeof fetch>();
const preview = {
  audience: "recipient", show_contacts: false, version_no: 7, text: "Design work",
  pages: [{ width: 400, height: 500, image: "data:image/png;base64,cGFnZQ==" }], count: 1,
};
const resumes = { total: 1, options: [{ label: "Product design", value: "design" }] };
const made = { id: "l1", url: "https://example.test/r/sample", qr: "data:image/svg+xml;base64,PHN2Zy8+" };
const press = (name: string) => act(async () => { fireEvent.click(screen.getByRole("button", { name })); });
const change = (name: string, value: string) => fireEvent.change(document.querySelector(`[name="${name}"]`)!, { target: { value } });
const submit = () => act(async () => { fireEvent.submit(document.querySelector("form")!); });
const toggle = (name: RegExp) => fireEvent.click(screen.getByRole("switch", { name }));
const details = () => {
  change("to", "recruiter@example.test");
  change("subject", "Interview");
  change("message", "Thanks for your time.");
};

beforeEach(() => {
  vi.stubGlobal("fetch", request.mockReset().mockImplementation(async () => Response.json(preview)));
  notify.mockReset();
  api.shareResume.mockReset().mockResolvedValue({ ok: true, data: made });
  api.changeLink.mockReset().mockResolvedValue({ ok: true });
  api.draftMail.mockReset().mockResolvedValue({
    ok: true, data: { title: "Product design", versionNo: 7, versionId: "verified-v7", body: "Thanks for your time.\nhttps://example.test/preview" },
  });
  api.sendMail.mockReset().mockResolvedValue({ ok: true });
});
afterEach(() => vi.unstubAllGlobals());

it("shows only a complete recipient preview matching the selected visibility", async () => {
  request.mockResolvedValueOnce(Response.json({ ...preview, audience: "owner" }))
    .mockResolvedValueOnce(Response.json({ ...preview, show_contacts: true }))
    .mockResolvedValueOnce(Response.json({ ...preview, text: null }));
  renderUI(<ShareForm resumes={resumes} />, "en");
  for (let attempt = 0; attempt < 3; attempt++) {
    await press("Preview as a visitor");
    expect(screen.getByRole("alert")).toHaveTextContent("We couldn’t load the visitor preview");
    expect(screen.queryByText("Design work")).toBeNull();
  }
  await press("Preview as a visitor");
  expect(screen.getByText("Visitor view of saved version 7")).toBeVisible();
  toggle(/Show contact details/);
  expect(screen.queryByText("Design work")).toBeNull();
  await press("Preview as a visitor");
  expect(request).toHaveBeenLastCalledWith("/api/preview/design?lang=en&audience=recipient&show_contacts=true", { cache: "no-store" });
  expect(api.shareResume).not.toHaveBeenCalled();
});

it("keeps contact details and downloads independent and shows the temporary address", async () => {
  renderUI(<ShareForm resumes={resumes} />, "en");
  toggle(/Allow download/);
  toggle(/Take comments/);
  await submit();
  const fields = api.shareResume.mock.calls[0]![0] as FormData;
  expect(Object.fromEntries(fields)).toMatchObject({ allow_download: "on", allow_comments: "on", show_contacts: "", card: "" });
  expect(screen.getByText(made.url)).toBeVisible();
  expect(screen.getByText(MESSAGES.en.shares.once)).toBeVisible();
  expect(document.querySelector("a[download]")).toHaveAttribute("href", made.qr);
});

it("omits the one-time warning for a custom address", async () => {
  renderUI(<ShareForm resumes={resumes} />, "en");
  change("slug", "design-portfolio");
  await submit();
  expect(screen.getByText("The link is ready")).toBeVisible();
  expect(screen.queryByText(MESSAGES.en.shares.once)).toBeNull();
});

it("retries a refused link with the same contact and download choices", async () => {
  api.shareResume.mockResolvedValueOnce({
    ok: false, error: { status: 422, title: "Review link details", fields: { slug: "Invalid" } },
  });
  renderUI(<ShareForm resumes={resumes} />, "en");
  toggle(/Show contact details/);
  toggle(/Allow download/);
  await submit();
  expect(screen.getByText("Review link details")).toBeVisible();
  expect(screen.getByRole("switch", { name: /Show contact details/ })).toBeChecked();
  expect(screen.getByRole("switch", { name: /Allow download/ })).toBeChecked();
  expect(screen.queryByText(made.url)).toBeNull();
  await submit();
  expect(api.shareResume).toHaveBeenCalledTimes(2);
  for (const [form] of api.shareResume.mock.calls) {
    expect(Object.fromEntries(form as FormData)).toMatchObject({ allow_download: "on", show_contacts: "on" });
  }
  expect(screen.getByText(made.url)).toBeVisible();
});

it("edits only the requested link and flags while retaining a blank replacement password", async () => {
  renderUI(<LinkSettings link={{
    id: "l2", resume_id: "design", purpose: null, mode: "latest", version_no: null,
    allow_download: true, show_contacts: false, allow_comments: false, card: false,
    locked: true, by_mail: false, url: null, download_count: 0, view_count: 0,
    last_viewed_at: null, revoked_at: null, created_at: "2026-01-01", expires_at: "2026-01-02",
  }} />, "en");
  toggle(/Show contact details/);
  toggle(/Allow download/);
  await submit();
  expect(Object.fromEntries(api.changeLink.mock.calls[0]![0] as FormData)).toMatchObject({
    id: "l2", allow_download: "", show_contacts: "on", password: "",
  });
});

it("keeps the version and idempotency key from review on a delivery retry", async () => {
  api.sendMail.mockResolvedValueOnce({ ok: false, error: { title: "No receipt yet" } });
  renderUI(<MailForm resumes={resumes} />, "en");
  details();
  toggle(/Allow the PDF download/);
  await submit();
  expect(api.sendMail).not.toHaveBeenCalled();
  expect(screen.getByText(/PDF download is disabled/)).toBeInTheDocument();
  expect(screen.getByText("recruiter@example.test")).toBeInTheDocument();
  expect(screen.getByText("https://example.test/preview").tagName).toBe("BDI");
  await press("Send the e-mail");
  expect(notify).toHaveBeenCalledWith(expect.objectContaining({ title: "No receipt yet", tone: "danger" }));
  const review = api.sendMail.mock.calls[0]![0] as FormData;
  expect(review.get("version_id")).toBe("verified-v7");
  expect(review.get("allow_download")).toBe("");
  expect(review.get("id")).toBeTruthy();
  await press("Send the e-mail");
  expect(api.sendMail.mock.calls[1]![0]).toBe(review);
  expect(screen.queryByText("Send the e-mail")).toBeNull();
  expect(notify).toHaveBeenLastCalledWith(expect.objectContaining({ tone: "success" }));
});

it("requires a fresh review after editing and never sends from the preview action", async () => {
  renderUI(<MailForm resumes={resumes} />, "en");
  details();
  await submit();
  expect(screen.getByText(/PDF download is enabled/)).toBeInTheDocument();
  await press("Change it");
  expect(document.querySelector('[name="message"]')).toHaveValue("Thanks for your time.");
  change("to", "new@example.test");
  await submit();
  expect(screen.getByText("new@example.test")).toBeInTheDocument();
  expect(api.draftMail).toHaveBeenCalledTimes(2);
  expect(api.sendMail).not.toHaveBeenCalled();
});
