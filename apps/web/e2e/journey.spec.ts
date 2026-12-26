import { writeFile } from "node:fs/promises";
import { type Browser, expect, type Page, test } from "@playwright/test";
import { faults, look, newPerson, submit } from "./support";

/** Everything that needs no assistant; ai.spec.ts covers the rest. FILES keeps the downloads for a look at them. */
const NAME = "نگار صادقی";
const TITLE = "رزومهٔ اصلی";
const SECOND = "رزومهٔ کوتاه";
let owner: Page;
let resume = "";
let shared = "";
const username = `negar-${Date.now().toString(36)}`;

test.describe.configure({ mode: "serial" });
test.afterAll(() => owner?.context().close());

const saved = (page: Page) => expect(page.getByRole("status").filter({ hasText: /^ذخیره شد$/ }).first()).toBeVisible({ timeout: 20_000 });
const agree = (page: Page) => page.getByRole("alertdialog").or(page.getByRole("dialog")).getByRole("button").last();

async function visitor(browser: Browser) {
  const page = await (await browser.newContext({ locale: "fa-IR", timezoneId: "Asia/Tehran", viewport: { width: 1440, height: 900 } })).newPage();
  page.on("pageerror", (error) => faults.push(`visitor: script error ${error.message}`));
  return page;
}

test("a person writes a résumé that saves itself", async ({ browser }) => {
  owner = await newPerson(browser, NAME, "/resumes");
  await look(owner, "resumes-empty");
  await owner.goto("/resumes/new");
  await look(owner, "resume-new");
  await owner.locator('[name="title"]').first().fill(TITLE);
  await submit(owner, "title");
  await owner.waitForURL(/\/resumes\/[0-9a-f-]{36}$/);
  resume = new URL(owner.url()).pathname;

  await owner.getByLabel("نام و نام خانوادگی").fill(NAME);
  await owner.getByLabel("عنوان شغلی").fill("توسعه‌دهندهٔ ارشد بک‌اند");
  await owner.getByLabel("ایمیل").fill("negar@example.com");
  await owner.getByLabel("تلفن").fill("09121234567");
  await owner.getByLabel("شهر").fill("تهران");
  await owner.getByLabel("خلاصه").fill("هشت سال تجربهٔ ساخت سامانه‌های پرداخت و سرویس‌های پرترافیک با پایتون.");
  const work = owner.locator("#section-experience");
  await work.getByRole("button", { name: "افزودن شغل" }).click();
  await work.getByLabel("سمت").fill("توسعه‌دهندهٔ ارشد بک‌اند");
  await work.getByLabel("شرکت").fill("پرداخت آسان‌یار");
  await work.getByLabel("شروع").fill("2021-04");
  for (const [i, line] of ["زمان پاسخ درگاه پرداخت را از ۹۰۰ به ۲۵۰ میلی‌ثانیه رساندم.", "تیم چهارنفرهٔ بک‌اند را هدایت کردم و استقرار هفتگی را به روزانه رساندم."].entries()) {
    await work.getByRole("button", { name: "افزودن خط" }).click();
    await work.getByLabel(`خط ${"۱۲"[i]}`, { exact: true }).fill(line);
  }
  const study = owner.locator("#section-education");
  await study.getByRole("button", { name: "افزودن تحصیل" }).click();
  await study.getByLabel("مدرک").fill("کارشناسی");
  await study.getByLabel("رشته").fill("مهندسی نرم‌افزار");
  await study.getByLabel("دانشگاه یا مؤسسه").fill("دانشگاه تهران");
  await study.getByLabel("شروع").fill("2012");
  await study.getByLabel("پایان").fill("2016");
  const skills = owner.locator("#section-skills");
  for (const [i, skill] of ["Python", "PostgreSQL", "طراحی API"].entries()) {
    await skills.getByRole("button", { name: "افزودن مهارت" }).click();
    await skills.getByRole("textbox", { name: `مهارت‌ها ${"۱۲۳"[i]}` }).fill(skill);
  }
  await saved(owner);
  await owner.reload();
  await expect(owner.getByLabel("نام و نام خانوادگی")).toHaveValue(NAME);
  await expect(owner.locator("#section-skills input")).toHaveCount(3);
  await look(owner, "editor");
  await owner.getByText("بررسی رزومه", { exact: true }).click();
  await expect(owner.getByText("از ۱۰۰")).toBeVisible();
  await look(owner, "check");
  // nothing is written in English yet: the sheet says so instead of standing empty
  await owner.getByText("انگلیسی", { exact: true }).first().click();
  await owner.getByText("پیش‌نمایش", { exact: true }).click();
  await expect(owner.getByRole("heading", { name: "هنوز متن انگلیسی ندارد" })).toBeVisible();
  await expect(owner.getByRole("button", { name: "ترجمهٔ بقیه، یکی‌یکی با تأیید شما" })).toBeVisible();
});

test("two tabs cannot overwrite each other silently, and an old version stays", async () => {
  const other = await owner.context().newPage();
  await other.goto(resume);
  await expect(other.getByLabel("شهر")).toHaveValue("تهران");
  await owner.goto(resume);
  await owner.getByLabel("شهر").fill("اصفهان");
  await owner.waitForTimeout(1200);
  await saved(owner);
  await other.getByLabel("شهر").fill("شیراز");
  await expect(other.getByText("این رزومه در جای دیگری هم تغییر کرده است")).toBeVisible({ timeout: 20_000 });
  await look(other, "conflict");
  await other.getByRole("button", { name: "ذخیرهٔ تغییرات این صفحه" }).click();
  await saved(other);
  await other.close();
  await owner.reload();
  await expect(owner.getByLabel("شهر")).toHaveValue("شیراز");
  await owner.goto(`${resume}/versions`);
  await owner.locator('a[href*="version="]').filter({ hasNotText: "نسخهٔ فعلی" }).filter({ hasNotText: /^(فارسی|انگلیسی)$/ }).last().click();
  await expect(owner.locator("[data-difference]")).toBeVisible();
  await look(owner, "versions");
});

test("career facts are added by hand, and a text survives an assistant that does not answer", async () => {
  await owner.goto("/facts");
  await owner.getByRole("button", { name: "افزودن سابقه" }).click();
  const dialog = owner.getByRole("dialog");
  await dialog.locator('[name="type"]').selectOption("skill");
  await dialog.locator('[name="name"]').fill("Docker");
  await dialog.locator('button[type="submit"]').click();
  await expect(owner.getByText("Docker").first()).toBeVisible();
  await owner.goto("/import");
  await look(owner, "import");
  await owner.getByText("متن", { exact: true }).first().click();
  const words = `${NAME}، توسعه‌دهندهٔ بک‌اند در فروشگاه اینترنتی مهرگان از ۱۳۹۶ تا ۱۳۹۹`;
  await owner.locator("main textarea").fill(words);
  // the answer the gateway gives when no model is free; ai.spec.ts reads a text for real
  await owner.route("**/api/imports", (route) => route.fulfill({ status: 503, contentType: "application/problem+json", body: '{"code":"AI_UNAVAILABLE"}' }));
  await owner.getByRole("button", { name: "خواندن", exact: true }).click();
  const byHand = owner.getByRole("link", { name: "نوشتن دستی" });
  await expect(byHand).toBeVisible();
  await expect(owner.locator("main textarea")).toHaveValue(words);
  await owner.unroute("**/api/imports");
  await byHand.click();
  await owner.waitForURL(/\/resumes\/new$/);
  await owner.locator('[name="title"]').first().fill(SECOND);
  await submit(owner, "title");
  await owner.waitForURL(/\/resumes\/[0-9a-f-]{36}$/);
  await owner.goto("/facts");
  await look(owner, "facts");
  await owner.goto("/facts/glossary");
  await owner.locator('[name="fa"]').fill("درگاه پرداخت");
  await owner.locator('[name="en"]').fill("payment gateway");
  await submit(owner, "fa");
  await expect(owner.getByText("payment gateway").first()).toBeVisible();
  await look(owner, "glossary");
});

test("the résumé becomes PDF, Word and text files", async () => {
  test.setTimeout(180_000);
  await owner.goto(`/exports?resume=${resume.split("/").pop()}`);
  for (const [format, language, starts] of [
    ["pdf", "fa", "%PDF"],
    ["pdf", "en", "%PDF"],
    ["docx", "fa", "PK"],
    ["txt", "fa", ""],
  ] as const) {
    const links = owner.locator('a[href^="/api/open/exports/"]');
    const before = await links.count();
    await owner.locator('[name="format"]').selectOption(format);
    await owner.locator('[name="language"]').selectOption(language);
    await submit(owner, "resume_id");
    await expect(links).toHaveCount(before + 1, { timeout: 60_000 });
    const answer = await owner.request.get((await links.first().getAttribute("href")) ?? "");
    expect(answer.status()).toBe(200);
    const body = await answer.body();
    expect(body.subarray(0, starts.length).toString()).toBe(starts);
    if (format === "txt") expect(body.toString("utf8")).toContain("پرداخت آسان‌یار");
    if (process.env.FILES) await writeFile(`${process.env.FILES}/resume-${language}.${format}`, body);
  }
  await look(owner, "exports");
});

test("a file goes on to Jooya only after a yes, and an unknown job is said to be unread", async () => {
  await owner.goto("/tailor?job=00000000-0000-4000-8000-000000000000");
  await expect(owner.getByText("آگهی از جریان خوانده نشد")).toBeVisible();
  await expect(owner.locator('[name="job_text"]')).toBeVisible();
  await owner.goto("/exports");
  const send = owner.getByRole("button", { name: "ارسال به جویا" });
  test.skip(!(await send.count()), "Core gives Vitrin no address for Jooya yet");
  let address = "";
  await owner.route(/\/import\//, (route) => {
    address = route.request().url();
    return route.fulfill({ status: 200, contentType: "text/html", body: "<h1>Jooya</h1>" });
  });
  await send.first().click();
  await agree(owner).click();
  await expect.poll(() => address, { timeout: 30_000 }).toMatch(/\/import\/[\w-]+$/);
  await owner.unroute(/\/import\//);
});

test("a share link opens for a visitor until it is closed", async ({ browser }) => {
  await owner.goto(`/shares?resume=${resume.split("/").pop()}`);
  await owner.locator('[name="purpose"]').fill("شرکت راهکار");
  for (const name of ["اجازهٔ دانلود", "نمایش راه تماس"]) await owner.getByRole("switch", { name }).first().click();
  await submit(owner, "purpose");
  shared = ((await owner.locator("[data-share-url]").textContent()) ?? "").trim();
  expect(shared).toContain("/r/");
  const guest = await visitor(browser);
  await guest.goto(shared);
  const words = guest.locator("[data-pages] article");
  await expect(words).toContainText(NAME, { timeout: 60_000 });
  await expect(words).toContainText("negar@example.com");
  await look(guest, "shared");
  const file = await guest.request.get((await guest.getByRole("link", { name: "دانلود PDF" }).getAttribute("href")) ?? "");
  expect((await file.body()).subarray(0, 4).toString()).toBe("%PDF");
  await owner.goto("/shares");
  await expect(owner.getByText("۱ دانلود")).toBeVisible();
  await look(owner, "shares");
  await owner.getByRole("button", { name: "بستن لینک" }).first().click();
  await agree(owner).click();
  await expect(owner.getByRole("button", { name: "بستن لینک" })).toHaveCount(0);
  await guest.reload();
  await expect(guest.getByRole("heading", { name: "این لینک باز نیست" })).toBeVisible();
  await look(guest, "shared-closed");
  await guest.context().close();
});

test("a page is published, gets a message and a report", async ({ browser }) => {
  await owner.goto("/page");
  await owner.locator('[name="username"]').fill(username);
  await owner.locator('[name="resume_id"]').selectOption({ label: TITLE });
  if ((await owner.locator('[name="contact_enabled"]').inputValue()) !== "on") await owner.getByRole("switch").click();
  await submit(owner, "username");
  await owner.locator('[name="visibility"]').selectOption("public");
  await owner.getByRole("button", { name: "انتشار صفحه" }).click();
  await agree(owner).click();
  await expect(owner.getByRole("link", { name: "دیدن صفحه" })).toBeVisible();
  await look(owner, "page");
  const guest = await visitor(browser);
  await guest.goto(`/p/${username}`);
  await expect(guest.getByRole("heading", { level: 1, name: NAME })).toBeVisible();
  await expect(guest.getByText("negar@example.com")).toHaveCount(0);
  await look(guest, "public-page");
  await guest.locator('[name="sender_name"]').fill("امیر رستمی");
  await guest.locator('[name="sender_contact"]').fill("amir@example.com");
  await guest.locator('[name="message"]').fill("سلام، برای نقش بک‌اند در تیم ما وقت گفت‌وگو دارید؟");
  await submit(guest, "sender_name");
  await expect(guest.getByText("پیامتان فرستاده شد")).toBeVisible({ timeout: 60_000 });
  await guest.getByRole("button", { name: "گزارش این صفحه" }).click();
  await guest.locator('[name="reason"]').selectOption("false_information");
  await submit(guest, "reason");
  await expect(guest.getByText("گزارشتان را دریافت کردیم").first()).toBeVisible();
  await owner.goto("/page/messages");
  await expect(owner.getByText("برای نقش بک‌اند در تیم ما")).toBeVisible();
  await look(owner, "messages");
  // the visitor is counted once, the owner never
  await owner.goto(`/p/${username}`);
  await owner.waitForTimeout(1000);
  await owner.goto("/page");
  await expect(owner.locator("dl").getByText("۱", { exact: true })).toHaveCount(2);
  await owner.goto("/page/badges");
  await look(owner, "badges");
  await guest.context().close();
});

test("a deleted résumé waits in the trash, and support takes a request", async () => {
  await owner.goto("/resumes");
  await look(owner, "resumes");
  await owner.getByRole("button", { name: "حذف «رزومهٔ کوتاه»" }).click();
  await agree(owner).click();
  await expect(owner.getByRole("button", { name: "حذف «رزومهٔ کوتاه»" })).toHaveCount(0);
  await owner.goto("/resumes?view=trash");
  await look(owner, "trash");
  await owner.getByRole("button", { name: "برگرداندن" }).click();
  await expect(owner.getByRole("button", { name: "برگرداندن" })).toHaveCount(0);
  await owner.goto("/support");
  await owner.locator('[name="email"]').fill("negar@example.com");
  await owner.locator('[name="subject"]').fill("اندازهٔ کاغذ فایل");
  await owner.locator('[name="message"]').fill("آیا می‌توانم فایل را در اندازهٔ A5 بگیرم؟");
  await submit(owner, "subject");
  await expect(owner.locator("li").filter({ hasText: "اندازهٔ کاغذ فایل" })).toBeVisible();
  await look(owner, "support");
  await owner.goto("/console");
  await expect(owner.locator('[name="answer"]')).toHaveCount(0);
});

test("a person takes their data, closes the page and deletes everything", async ({ browser }) => {
  await owner.goto("/account");
  await look(owner, "account");
  const file = await owner.request.get("/api/export");
  expect(file.status()).toBe(200);
  expect(await file.text()).toContain("پرداخت آسان‌یار");
  await owner.goto("/page");
  await owner.getByRole("button", { name: "بستن صفحه" }).click();
  await agree(owner).click();
  await expect(owner.getByRole("link", { name: "دیدن صفحه" })).toHaveCount(0);
  const guest = await visitor(browser);
  await guest.goto(`/p/${username}`);
  await expect(guest.getByRole("heading", { name: "این صفحه باز نیست" })).toBeVisible();
  await guest.context().close();
  await owner.goto("/account");
  await owner.getByRole("button", { name: "حذف اطلاعات من از ویترین" }).click();
  await agree(owner).click();
  await expect(owner.getByText("اطلاعات شما حذف شد").first()).toBeVisible();
  await owner.goto("/resumes");
  await expect(owner.getByText("هنوز رزومه‌ای ندارید")).toBeVisible();
});

test("no page seen above has an accessibility fault, a script error or sideways scrolling", () => {
  expect(faults).toEqual([]);
});
