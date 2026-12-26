import { expect, type Page, test } from "@playwright/test";
import { faults, look, newPerson, submit } from "./support";

/** The parts a model writes, through Core's gateway. Core must have a model configured; answers can take minutes. */
let owner: Page;

test.describe.configure({ mode: "serial", timeout: 300_000 });
test.afterAll(() => owner?.context().close());

const JOB = `به یک توسعه‌دهندهٔ بک‌اند مسلط به Python و PostgreSQL نیاز داریم.
وظایف: طراحی و نگهداری API، بهبود کارایی پایگاه داده، همکاری با تیم محصول.
مهارت‌های لازم: Python، PostgreSQL، Redis، Kubernetes، آشنایی با پرداخت الکترونیک.`;

test("a story becomes a draft, and the person decides to keep it", async ({ browser }) => {
  owner = await newPerson(browser, "کاوه مرادی", "/resumes/new");
  await owner.locator('[name="user_story"]').fill(
    "من کاوه مرادی هستم. از فروردین ۱۴۰۰ در شرکت پرداخت آسان‌یار توسعه‌دهندهٔ بک‌اند بوده‌ام. با Python و PostgreSQL سرویس تسویه را ساختم و زمان تسویه را از دو ساعت به بیست دقیقه رساندم. کارشناسی مهندسی نرم‌افزار از دانشگاه تهران دارم.",
  );
  await submit(owner, "user_story");
  await expect(owner.getByRole("heading", { name: "پیش‌نویس", exact: true })).toBeVisible({ timeout: 150_000 });
  await look(owner, "story-draft");
  await owner.getByRole("button", { name: "نگه‌داشتن این رزومه" }).click();
  await owner.waitForURL(/\/resumes\/[0-9a-f-]{36}$/);
});

test("a translation enters the résumé only when it is accepted", async () => {
  await owner.getByText("انگلیسی", { exact: true }).first().click();
  const left = async () => Number(await owner.locator("[data-untranslated]").getAttribute("data-untranslated"));
  const before = await left();
  await owner.getByRole("button", { name: "ترجمهٔ بقیه، یکی‌یکی با تأیید شما" }).click();
  const offer = owner.getByRole("group", { name: "ترجمهٔ پیشنهادی" });
  await expect(offer).toBeVisible({ timeout: 150_000 });
  expect(await left()).toBe(before);
  await look(owner, "translation");
  await offer.getByRole("button", { name: "قبول" }).click();
  await expect.poll(left).toBe(before - 1);
});

test("a job is compared, and nothing suggested is applied without a yes", async () => {
  await owner.goto("/tailor");
  await owner.locator('[name="job_title"]').fill("توسعه‌دهندهٔ بک‌اند");
  await owner.locator('[name="company"]').fill("راهکار");
  await owner.locator('[name="job_text"]').fill(JOB);
  await submit(owner, "job_text");
  await owner.waitForURL(/\/tailor\/[0-9a-f-]{36}$/, { timeout: 280_000 });
  await expect(owner.getByText("PostgreSQL").first()).toBeVisible();
  await look(owner, "tailoring");
  const accept = owner.getByRole("button", { name: "قبول" });
  const offers = await accept.count();
  console.log(`suggestions offered: ${offers}`);
  if (offers) {
    await accept.first().click();
    await expect(accept).toHaveCount(offers - 1, { timeout: 30_000 });
  }
});

test("a cover letter is written for that job", async () => {
  await owner.goto("/letters");
  await submit(owner, "about");
  await owner.waitForURL(/\/letters\/[0-9a-f-]{36}$/, { timeout: 150_000 });
  expect((await owner.locator("main textarea").inputValue()).length).toBeGreaterThan(100);
  await look(owner, "letter");
});

test("a pasted text is read into facts that wait for a yes", async () => {
  await owner.goto("/import");
  await owner.getByText("متن", { exact: true }).first().click();
  await owner.locator("main textarea").fill(
    "کاوه مرادی\nتوسعه‌دهندهٔ بک‌اند\nkaveh@example.com\n09121234567\n\nسوابق کاری\nتوسعه‌دهندهٔ بک‌اند، فروشگاه اینترنتی مهرگان\n2018-02 - 2021-03\n- سرویس سفارش را بازنویسی کردم و خطای ثبت سفارش ۴۰٪ کم شد.\n\nتحصیلات\nکارشناسی مهندسی نرم‌افزار، دانشگاه تهران\n2012 - 2016\n\nمهارت‌ها\nPython, Redis, Kafka",
  );
  await owner.getByRole("button", { name: "خواندن", exact: true }).click();
  await owner.waitForURL(/\/import\/[0-9a-f-]{36}$/, { timeout: 180_000 });
  await expect(owner.locator('input[name="fact_id"]').first()).toBeAttached({ timeout: 80_000 });
  console.log(`read with a model: ${(await owner.getByText("دستیار در دسترس نبود").count()) === 0}`);
  await look(owner, "import-text");
});

test("the pages with a model's text have no fault", () => {
  expect(faults).toEqual([]);
});
