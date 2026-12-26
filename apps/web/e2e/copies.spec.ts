import { expect, type Page, test } from "@playwright/test";
import { faults, look, newPerson, submit } from "./support";

/** A copy for a job and its base, a page that got too long, the questions about results, and the file for a job. No model is needed. */
let owner: Page;
let copy = "";
const BASE = "رزومهٔ اصلی";
const JOB = "طراح محصول برای تیم پرداخت می‌خواهیم. تسلط به Figma و تجربهٔ پژوهش کاربر لازم است. کار با تیم فنی و تحویل طرح به توسعه‌دهنده‌ها بخشی از کار است.";

test.describe.configure({ mode: "serial", timeout: 240_000 });
test.afterAll(async () => {
  await owner?.context().close();
});
const saved = async (page: Page) => {
  await page.waitForTimeout(1200);
  await expect(page.getByRole("status").filter({ hasText: /^ذخیره شد$/ }).first()).toBeVisible({ timeout: 20_000 });
};

test("a copy for a job is offered what changes in its base", async ({ browser }) => {
  owner = await newPerson(browser, "نرگس احمدی", "/resumes/new");
  await owner.locator('[name="title"]').first().fill(BASE);
  await submit(owner, "title");
  await owner.waitForURL(/\/resumes\/[0-9a-f-]{36}$/);
  const base = new URL(owner.url()).pathname;
  await owner.getByLabel("نام و نام خانوادگی").fill("نرگس احمدی");
  const work = owner.locator("#section-experience");
  await work.getByRole("button", { name: "افزودن شغل" }).click();
  await work.getByRole("textbox", { name: "سمت" }).fill("طراح محصول");
  await work.getByRole("textbox", { name: "شرکت" }).fill("کیف پول همراه");
  await work.getByRole("button", { name: "افزودن خط" }).click();
  await work.getByRole("textbox", { name: "خط ۱" }).fill("طراحی مسیر پرداخت برای برنامهٔ موبایل");
  await saved(owner);

  await owner.goto(`/tailor?resume=${base.split("/").pop()}`);
  await owner.locator('[name="job_title"]').fill("طراح محصول پرداخت");
  await owner.locator('[name="job_text"]').fill(JOB);
  await submit(owner, "job_text");
  await owner.waitForURL(/\/tailor\/[0-9a-f-]{36}$/, { timeout: 120_000 });
  await owner.goto("/resumes");
  // the copy never left Vitrin: that is the one next step, with its evidence
  await expect(owner.locator("[data-steps]")).toContainText("طراح محصول پرداخت");
  copy = (await owner.locator('[data-steps] a[href*="/exports?resume="]').getAttribute("href"))?.split("resume=")[1] ?? "";
  expect(copy).toMatch(/^[0-9a-f-]{36}$/);

  await owner.goto(base);
  await owner.getByLabel("عنوان شغلی").fill("طراح ارشد محصول");
  await saved(owner);
  await owner.goto("/resumes");
  await owner.locator(`[data-steps] a[href$="/resumes/${copy}/base"]`).click();
  const offer = owner.locator('[data-offer="change"]');
  await expect(offer).toContainText("طراح ارشد محصول");
  await look(owner, "base");
  await offer.locator("input").check();
  await submit(owner, "base_version_id");
  await owner.waitForURL(new RegExp(`/resumes/${copy}$`));
  await expect(owner.getByLabel("عنوان شغلی")).toHaveValue("طراح ارشد محصول");
  await owner.goto(`/resumes/${copy}/base`);
  await expect(owner.locator("[data-offer]")).toHaveCount(0);
});

test("a next step that is not useful does not come back", async () => {
  await owner.goto("/resumes");
  await owner.locator("[data-steps] form button, [data-steps] button").last().click();
  await expect(owner.locator("[data-steps]")).toHaveCount(0);
  await owner.reload();
  await expect(owner.locator("[data-steps]")).toHaveCount(0);
});

test("questions ask for results, and the answer reaches the line only with a yes", async () => {
  await owner.goto(`/resumes/${copy}`);
  await owner.getByText("سؤال‌ها", { exact: true }).click();
  const panel = owner.locator("[data-questions]");
  await expect(panel).toContainText("طراحی مسیر پرداخت");
  await look(owner, "questions");
  // whatever the assistant does, the person can word the line; without it that is the only way
  await panel.getByRole("textbox").fill("سه تیم از این مسیر استفاده کردند");
  await panel.getByRole("button", { name: "ذخیرهٔ جواب" }).click();
  const words = panel.getByRole("group").getByRole("textbox");
  await expect(words).toBeVisible({ timeout: 150_000 });
  await words.fill("طراحی مسیر پرداخت موبایل که ۳ تیم از آن استفاده کردند");
  await panel.getByRole("button", { name: "قبول" }).click();
  await expect(owner.locator("#section-experience").getByRole("textbox", { name: "خط ۱" })).toHaveValue(/۳ تیم/);
  await expect(owner.locator("#section-experience").getByRole("textbox", { name: "شرکت" })).toHaveValue("کیف پول همراه");
  await saved(owner);
});

test("a line taken off the page stays in the résumé and leaves the preview", async () => {
  const line = owner.locator("#section-experience");
  await owner.getByText("پیش‌نمایش", { exact: true }).click();
  const pages = owner.locator('[data-pages][aria-busy="false"] article');
  await expect(pages).toContainText("۳ تیم", { timeout: 60_000 });
  await line.getByRole("button", { name: "برداشتن خط ۱ از صفحه" }).click();
  await saved(owner);
  await expect(pages).not.toContainText("۳ تیم", { timeout: 60_000 });
  await expect(line.getByRole("textbox", { name: "خط ۱" })).toHaveValue(/۳ تیم/);
  await line.getByRole("button", { name: "برگرداندن خط ۱ به صفحه" }).click();
  await saved(owner);
  await expect(pages).toContainText("۳ تیم", { timeout: 60_000 });
});

test("the check by kind of work names what is missing and goes there", async () => {
  await owner.getByText("بررسی رزومه", { exact: true }).click();
  await owner.getByLabel("این رزومه برای چه کاری است؟").selectOption("design");
  const list = owner.locator('[data-job="design"]');
  await expect(list.getByRole("listitem")).toHaveCount(4);
  await look(owner, "check-by-job");
  await list.getByRole("button", { name: "رفتن به پروژه‌ها" }).click();
  await expect(owner.locator("#section-projects")).toBeInViewport();
});

test("one file holds what a job needs", async () => {
  await owner.goto(`/exports?resume=${copy}`);
  await owner.locator('[name="format"]').selectOption("zip");
  await submit(owner, "resume_id");
  const links = owner.locator('a[href^="/api/open/exports/"]');
  await expect(links).toHaveCount(1, { timeout: 90_000 });
  const body = await (await owner.request.get((await links.first().getAttribute("href")) ?? "")).body();
  expect(body.subarray(0, 2).toString()).toBe("PK");
  for (const ending of [".pdf", ".docx", ".txt"]) expect(body.includes(ending)).toBe(true);
});

test("nothing went wrong on the way", () => {
  expect(faults).toEqual([]);
});
