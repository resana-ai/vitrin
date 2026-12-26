import { writeFile } from "node:fs/promises";
import { expect, type Page, test } from "@playwright/test";
import { linkedin } from "./files";
import { faults, look, mailTo, newPerson, submit } from "./support";

/** One person from LinkedIn's file to a résumé that is designed, exported, sent, opened and closed again. */
const NAME = "مریم کریمی";
const TITLE = "رزومهٔ مدیر محصول";
const HR = `hr-${Date.now().toString(36)}@resana.test`;
const PASSWORD = "bahar-1405";
let owner: Page;
let guest: Page;
let resume = "";
let link = "";

test.describe.configure({ mode: "serial", timeout: 240_000 });
test.afterAll(async () => {
  await owner?.context().close();
  await guest?.context().close();
});
const saved = (page: Page) => expect(page.getByRole("status").filter({ hasText: /^ذخیره شد$/ }).first()).toBeVisible({ timeout: 20_000 });
const agree = (page: Page) => page.getByRole("alertdialog").or(page.getByRole("dialog")).getByRole("button").last();
/** The pages are drawn and belong to the last save. */
const drawn = async (page: Page) => {
  await expect(page.locator('[data-pages][aria-busy="false"] img').first()).toBeVisible({ timeout: 60_000 });
};

test("LinkedIn's export file becomes a résumé", async ({ browser }) => {
  owner = await newPerson(browser, NAME, "/import");
  await owner.getByText("خروجی لینکدین", { exact: true }).click();
  await owner.locator('input[type="file"]').setInputFiles({ name: "Basic_LinkedInDataExport.zip", mimeType: "application/zip", buffer: linkedin() });
  await owner.getByRole("button", { name: "خواندن", exact: true }).click();
  await owner.waitForURL(/\/import\/[0-9a-f-]{36}$/, { timeout: 60_000 });
  const facts = owner.locator('input[name="fact_id"]');
  await expect(facts.first()).toBeAttached({ timeout: 120_000 });
  await expect(owner.getByText("maryam@example.com")).toBeVisible();
  await expect(owner.getByText("این پیام خصوصی است")).toHaveCount(0);
  await look(owner, "import-review");
  for (const box of await facts.all()) await box.check();
  if ((await owner.locator('input[name="make_resume"]').inputValue()) !== "on") await owner.getByRole("checkbox", { name: /رزومه/ }).click();
  await owner.locator('[name="title"]').fill(TITLE);
  await submit(owner, "make_resume");
  await expect(facts).toHaveCount(0, { timeout: 30_000 });
  await owner.goto("/resumes");
  await owner.getByRole("link", { name: TITLE }).first().click();
  await owner.waitForURL(/\/resumes\/[0-9a-f-]{36}$/);
  resume = new URL(owner.url()).pathname;
  await expect(owner.getByLabel("نام و نام خانوادگی")).toHaveValue(NAME);
  await expect(owner.locator("#section-experience").getByLabel("سمت").first()).toHaveValue("مدیر محصول");
  await drawn(owner);
  await look(owner, "editor");
});

test("the design is chosen, and the file has the pages the preview showed", async () => {
  await owner.locator("#section-more").getByRole("button", { name: "جوایز" }).click();
  await owner.locator("#section-awards").getByLabel("عنوان", { exact: true }).fill("محصول برگزیدهٔ سال");
  await owner.locator("#section-awards").getByLabel("صادرکننده").fill("جشنوارهٔ وب");
  await saved(owner);
  await owner.getByText("طراحی", { exact: true }).first().click();
  await owner.getByRole("radio", { name: "خط زمان" }).check({ force: true });
  await owner.waitForTimeout(1200);
  await saved(owner);
  await drawn(owner);
  await owner.getByRole("button", { name: "سبزآبی" }).click();
  await owner.getByRole("button", { name: "پنهان‌کردن زبان‌ها" }).click();
  await owner.waitForTimeout(1200);
  await saved(owner);
  await drawn(owner);
  await expect(owner.locator('[data-section="languages"]')).toBeVisible();
  await expect(owner.locator("[data-pages] article")).toContainText("محصول برگزیدهٔ سال");
  await expect(owner.locator("[data-pages] article")).not.toContainText("انگلیسی");
  await look(owner, "design");
  console.log(`pages in the preview: ${await owner.locator("[data-pages]").getAttribute("data-pages")}`); // compared with the file by the script that keeps FILES

  await owner.goto(`/exports?resume=${resume.split("/").pop()}`);
  const links = owner.locator('a[href^="/api/open/exports/"]');
  for (const [format, starts, holds] of [
    ["pdf", "%PDF", ""],
    ["docx", "PK", ""],
    ["json", "{", "محصول برگزیدهٔ سال"],
    ["vitrin", "{", "timeline"],
    ["tex", "%", "\\begin{document}"],
    ["md", "", "آموزش نیک"],
  ] as const) {
    const before = await links.count();
    await owner.locator('[name="format"]').selectOption(format);
    await submit(owner, "resume_id");
    await expect(links).toHaveCount(before + 1, { timeout: 90_000 });
    const answer = await owner.request.get((await links.first().getAttribute("href")) ?? "");
    expect(answer.status(), format).toBe(200);
    const body = await answer.body();
    expect(body.subarray(0, starts.length).toString(), format).toBe(starts);
    if (holds) expect(body.toString("utf8"), format).toContain(holds);
    if (process.env.FILES) await writeFile(`${process.env.FILES}/linkedin.${format}`, body);
  }
  await look(owner, "exports");
});

test("a file for exchange is read back as a résumé", async () => {
  const id = await owner.locator('a[href^="/api/open/exports/"]').evaluateAll((all) => all.map((a) => a.getAttribute("href")));
  const file = await owner.request.get(id[3] ?? ""); // newest first: md, tex, vitrin, json, docx, pdf
  expect(file.status()).toBe(200);
  await owner.goto("/import");
  await owner.getByText("فایل JSON", { exact: true }).click();
  await owner.locator('input[type="file"]').setInputFiles({ name: "resume.json", mimeType: "application/json", buffer: await file.body() });
  await owner.getByRole("button", { name: "خواندن", exact: true }).click();
  await expect(owner.locator('[data-read="json_resume"]')).toContainText("آموزش نیک", { timeout: 30_000 });
  await look(owner, "import-json");
  await owner.getByRole("button", { name: "نگه‌داشتن این رزومه" }).click();
  await owner.waitForURL(/\/resumes\/[0-9a-f-]{36}$/);
  await expect(owner.getByLabel("نام و نام خانوادگی")).toHaveValue(NAME);
});

test("it is sent by e-mail only after the whole message was seen", async () => {
  await owner.goto(`/shares?view=mail&resume=${resume.split("/").pop()}`);
  await owner.locator('[name="to"]').fill(HR);
  await owner.locator('[name="subject"]').fill("درخواست همکاری، مدیر محصول");
  await owner.locator('[name="message"]').fill("سلام،\nرزومه‌ام را برای نقش مدیر محصول می‌فرستم.\nسپاس، مریم");
  await owner.locator('[name="password"]').fill(PASSWORD);
  await submit(owner, "to");
  const draft = owner.locator("[data-mail-draft]");
  await expect(draft).toContainText("رزومه‌ام را برای نقش مدیر محصول می‌فرستم.", { timeout: 30_000 });
  await expect(draft).not.toContainText(PASSWORD);
  await look(owner, "mail-draft");
  expect(await mailTo(HR, 0)).toBe("");
  // back to the text, which must still be there
  await draft.getByRole("button", { name: "تغییر متن" }).click();
  await expect(owner.locator('[name="to"]')).toHaveValue(HR);
  await submit(owner, "to");
  await draft.getByRole("button", { name: "ارسال ایمیل" }).click();
  await expect(owner.locator("li").filter({ hasText: HR })).toBeVisible({ timeout: 40_000 });
  await look(owner, "mail-sent");
  const text = await mailTo(HR);
  expect(text).toContain("رزومه‌ام را برای نقش مدیر محصول می‌فرستم.");
  expect(text).not.toContain(PASSWORD);
  link = /https?:\/\/\S+\/r\/[\w-]+/.exec(text)?.[0] ?? "";
  expect(link).toBeTruthy();
});

test("the receiver opens the link with the password, and only until it is switched off", async ({ browser }) => {
  guest = await (await browser.newContext({ locale: "fa-IR", timezoneId: "Asia/Tehran", viewport: { width: 1440, height: 900 } })).newPage();
  guest.on("pageerror", (error) => faults.push(`guest: script error ${error.message}`));
  await guest.goto(link);
  await expect(guest.getByRole("heading", { name: "این رزومه رمز دارد" })).toBeVisible();
  expect(await guest.content()).not.toContain(NAME);
  await look(guest, "shared-locked");
  await guest.locator('[name="password"]').fill("something-else");
  await submit(guest, "password");
  await expect(guest.getByText("رمز درست نیست").first()).toBeVisible();
  await guest.locator('[name="password"]').fill(PASSWORD);
  await submit(guest, "password");
  await expect(guest.locator("[data-pages] img").first()).toBeVisible({ timeout: 60_000 });
  await expect(guest.locator("[data-pages] article")).toContainText("آموزش نیک");
  await expect(guest.locator("[data-pages] article")).not.toContainText("انگلیسی"); // the hidden section
  expect(await guest.content()).not.toContain("maryam@example.com");
  await look(guest, "shared");
  const file = await guest.request.get((await guest.getByRole("link", { name: "دانلود PDF" }).getAttribute("href")) ?? "");
  expect((await file.body()).subarray(0, 4).toString()).toBe("%PDF");
  await owner.goto("/shares");
  await expect(owner.getByText("۱ دانلود")).toBeVisible();
  await owner.getByRole("button", { name: "بستن لینک" }).first().click();
  await agree(owner).click();
  await expect(owner.getByRole("button", { name: "بستن لینک" })).toHaveCount(0);
  await guest.reload();
  await expect(guest.getByRole("heading", { name: "این لینک باز نیست" })).toBeVisible();
  expect(await guest.content()).not.toContain(NAME);
  expect((await guest.request.get(`/api/share/${link.split("/").pop()}/download`)).ok()).toBe(false);
});

test("a reader proposes a wording, and it enters the résumé only when the owner accepts it", async () => {
  await owner.goto(`/shares?resume=${resume.split("/").pop()}`);
  const slug = `maryam-${Date.now().toString(36)}`;
  await owner.locator('[name="purpose"]').fill("نظر یک دوست");
  await owner.locator('[name="slug"]').fill(slug);
  await owner.locator('[name="password"]').first().fill(PASSWORD);
  await owner.getByRole("switch", { name: "گرفتن نظر" }).first().click();
  await submit(owner, "purpose");
  await expect(owner.locator("[data-share-url]")).toContainText(`/r/${slug}`);
  await expect(owner.locator("[data-share-qr]")).toBeVisible();
  await look(owner, "shares");
  await guest.goto(`/r/${slug}`);
  await guest.locator('[name="password"]').fill(PASSWORD);
  await submit(guest, "password");
  await guest.locator('[name="author"]').fill("کیان فرهادی");
  const line = guest.locator('[name="path"] option').filter({ hasText: "نقشهٔ راه سه تیم" });
  await guest.locator('[name="path"]').selectOption((await line.getAttribute("value")) ?? "");
  await guest.locator('[name="proposal"]').fill("نقشهٔ راه سه تیم دوازده‌نفره را هماهنگ کردم.");
  await submit(guest, "author");
  await expect(guest.getByText("نظر شما فرستاده شد")).toBeVisible({ timeout: 60_000 });
  await owner.goto("/shares?view=comments");
  await expect(owner.getByText("نقشهٔ راه سه تیم دوازده‌نفره را هماهنگ کردم.")).toBeVisible();
  await look(owner, "comments");
  await owner.getByRole("button", { name: "گذاشتن در رزومه" }).click();
  await expect(owner.locator('[data-comment="accepted"]')).toBeVisible();
  await owner.goto(resume);
  await expect(owner.locator("#section-experience textarea").filter({ hasText: "دوازده‌نفره" })).toHaveCount(1);
});

test("no page of the scenario has an accessibility fault, a script error or sideways scrolling", () => {
  expect(faults).toEqual([]);
});
