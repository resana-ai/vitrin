import { expect, type Page, test } from "@playwright/test";
import { faults, look, newPerson, submit } from "./support";

/** Every page of somebody with a little data, in both languages, on a phone and in light mode. */
const named = process.env.PAGE_NAME ?? `sara-${Date.now().toString(36)}`;
type Person = { page: Page; resume: string; username: string };
const people: Partial<Record<"fa" | "en", Person>> = {};

/** What each of them writes. The English pages belong to somebody who works in English. */
const WORDS = {
  fa: {
    at: "", person: "سارا یوسفی", title: "رزومهٔ طراحی محصول", headline: "طراح محصول", city: "تهران", company: "کیف پول همراه", purpose: "شرکت راهکار",
    summary: "پنج سال طراحی محصول‌های مالی، از پژوهش کاربر تا تحویل به تیم فنی.",
    line: "مسیر ثبت‌نام را بازطراحی کردم و تکمیل آن از ۴۸٪ به ۷۱٪ رسید.",
    skills: ["Figma", "پژوهش کاربر", "نمونه‌سازی"], email: "sara@example.com",
    name: "نام و نام خانوادگی", role: "عنوان شغلی", mail: "ایمیل", phone: "تلفن", town: "شهر", about: "خلاصه", addJob: "افزودن شغل", position: "سمت", firm: "شرکت",
    start: "شروع", addLine: "افزودن خط", lineOne: "خط ۱", addSkill: "افزودن مهارت", saved: /^ذخیره شد$/, addFact: "افزودن سابقه", publish: "انتشار صفحه", view: "دیدن صفحه",
  },
  en: {
    at: "/en", person: "Emma Clarke", title: "Product design résumé", headline: "Product designer", city: "Tehran", company: "Harbour Pay", purpose: "Northwind",
    summary: "Five years of designing finance products, from user research to handing over to engineering.",
    line: "Redesigned the sign-up flow and raised completion from 48% to 71%.",
    skills: ["Figma", "User research", "Prototyping"], email: "emma@example.com",
    name: "Full name", role: "Headline", mail: "Email", phone: "Phone", town: "City", about: "Summary", addJob: "Add a job", position: "Position", firm: "Company",
    start: "Start", addLine: "Add a line", lineOne: "Line 1", addSkill: "Add a skill", saved: /^Saved$/, addFact: "Add a fact", publish: "Publish the page", view: "View the page",
  },
} as const;

test.describe.configure({ timeout: 600_000, mode: "serial" });
test.afterAll(async () => {
  for (const person of Object.values(people)) await person.page.context().close();
});

const kinds = ["fa", "en", "mobile", "light"] as const;
/** TOUR_KINDS=fa,en draws only those, for a machine that cannot do all four in one go. */
const wanted = process.env.TOUR_KINDS?.split(",") ?? [...kinds];
/** TOUR_ONLY=light-,mobile-design draws only the pictures whose name begins so. */
const only = process.env.TOUR_ONLY?.split(",") ?? [""];

for (const lang of ["fa", "en"] as const) test(`somebody has a résumé, a fact, a file, a link and a page: ${lang}`, async ({ browser }) => {
  test.skip(!wanted.some((kind) => (kind === "en") === (lang === "en")), "none of the wanted pictures shows this person");
  const w = WORDS[lang];
  const username = lang === "fa" ? named : named.replace(/^sara/, "emma");
  const owner = await newPerson(browser, w.person, `${w.at}/resumes/new`);
  const box = (label: string) => owner.getByRole("textbox", { name: label });
  await owner.locator('[name="title"]').first().fill(w.title);
  await submit(owner, "title");
  await owner.waitForURL(/\/resumes\/[0-9a-f-]{36}$/);
  people[lang] = { page: owner, resume: new URL(owner.url()).pathname.replace(/^\/en/, ""), username };
  const inEnglish = owner.getByRole("radio", { name: "English" }).or(owner.getByRole("tab", { name: "English" }));
  if (lang === "en" && (await inEnglish.count())) await inEnglish.first().click();
  await box(w.name).fill(w.person);
  await box(w.role).fill(w.headline);
  await box(w.mail).fill(w.email);
  await box(w.phone).fill("09351234567");
  await box(w.town).fill(w.city);
  await box(w.about).fill(w.summary);
  const work = owner.locator("#section-experience");
  await work.getByRole("button", { name: w.addJob }).click();
  await work.getByRole("textbox", { name: w.position }).fill(w.headline);
  await work.getByRole("textbox", { name: w.firm }).fill(w.company);
  await work.getByRole("textbox", { name: w.start }).fill("2020-07");
  await work.getByRole("button", { name: w.addLine }).click();
  await work.getByRole("textbox", { name: w.lineOne }).fill(w.line);
  for (const [i, skill] of w.skills.entries()) {
    await owner.locator("#section-skills").getByRole("button", { name: w.addSkill }).click();
    await owner.locator("#section-skills input").nth(i).fill(skill);
  }
  await owner.waitForTimeout(1500);
  await expect(owner.getByRole("status").filter({ hasText: w.saved }).first()).toBeVisible({ timeout: 20_000 });
  await expect(owner.locator('[data-pages][aria-busy="false"] img').first()).toBeVisible({ timeout: 60_000 });

  // the pictures are worth having even when one of these fails: journey.spec.ts proves each of them
  const steps: Record<string, () => Promise<void>> = {
    fact: async () => {
      await owner.goto(`${w.at}/facts`);
      await owner.getByRole("button", { name: w.addFact }).click();
      await owner.getByRole("dialog").locator('[name="type"]').selectOption("skill");
      await owner.getByRole("dialog").locator('[name="name"]').fill("Figma");
      await owner.getByRole("dialog").locator('button[type="submit"]').click();
      await expect(owner.getByRole("dialog")).toHaveCount(0);
    },
    file: async () => {
      await owner.goto(`${w.at}/exports`);
      await submit(owner, "resume_id");
      await expect(owner.locator('a[href^="/api/open/exports/"]')).toHaveCount(1, { timeout: 60_000 });
    },
    link: async () => {
      await owner.goto(`${w.at}/shares`);
      await owner.locator('[name="purpose"]').fill(w.purpose);
      await submit(owner, "purpose");
      await expect(owner.locator("[data-share-url]")).toBeVisible();
    },
    page: async () => {
      await owner.goto(`${w.at}/page`);
      await owner.locator('[name="username"]').fill(username);
      if ((await owner.locator('[name="contact_enabled"]').inputValue()) !== "on") await owner.getByRole("switch").click();
      await submit(owner, "username");
      await owner.getByRole("button", { name: w.publish }).click();
      await owner.getByRole("alertdialog").or(owner.getByRole("dialog")).getByRole("button").last().click();
      await expect(owner.getByRole("link", { name: w.view })).toBeVisible();
    },
  };
  for (const [name, step] of Object.entries(steps)) await step().catch((error: Error) => faults.push(`${lang} ${name}: ${error.message.slice(0, 300)}`));
});

for (const kind of kinds.filter((name) => wanted.includes(name))) test(`every page is drawn: ${kind}`, async ({ browser }) => {
  const { page: owner, resume, username } = people[kind === "en" ? "en" : "fa"]!;
  const state = await owner.context().storageState();
  const pages: [string, string][] = [
    ["start", "/"],
    ["resumes", "/resumes"],
    ["resume-new", "/resumes/new"],
    ["editor", resume],
    ["versions", `${resume}/versions`],
    ["design", resume],
    ["import", "/import"],
    ["facts", "/facts"],
    ["glossary", "/facts/glossary"],
    ["tailor", "/tailor"],
    ["letters", "/letters"],
    ["exports", "/exports"],
    ["shares", "/shares"],
    ["mail", "/shares?view=mail"],
    ["comments", "/shares?view=comments"],
    ["page", "/page"],
    ["messages", "/page/messages"],
    ["badges", "/page/badges"],
    ["public-page", `/p/${username}`],
    ["support", "/support"],
    ["account", "/account"],
    ["docs", "/docs"],
    ["scoring", "/scoring"],
    ["privacy", "/privacy"],
  ];
  const context = await browser.newContext({
    storageState: state,
    locale: kind === "en" ? "en-US" : "fa-IR",
    timezoneId: "Asia/Tehran",
    viewport: kind === "mobile" ? { width: 390, height: 844 } : { width: 1440, height: 900 },
  });
  const page = await context.newPage();
  page.on("pageerror", (error) => faults.push(`${kind}: script error ${error.message}`));
  if (kind === "light") {
    await page.goto("/resumes");
    await page.locator("header button[aria-haspopup=menu]:has(.lucide-moon)").first().click();
    await page.getByRole("menuitemradio").first().click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  }
  for (const [name, path] of pages.filter(([page]) => only.some((start) => `${kind}-${page}`.startsWith(start)))) {
    try {
      await page.goto(kind === "en" ? `/en${path === "/" ? "" : path}` : path);
      if (name === "design") await page.getByText(kind === "en" ? "Design" : "طراحی", { exact: true }).first().click();
      if (path === resume) await page.locator('[data-pages][aria-busy="false"] img, h2:has-text("No English text yet")').first().waitFor({ timeout: 60_000 });
      await look(page, `${kind}-${name}`);
    } catch (error) {
      faults.push(`${kind}-${name}: ${(error as Error).message.slice(0, 200)}`);
    }
  }
  await context.close();
});

test("no page has an accessibility fault, a script error or sideways scrolling", () => {
  expect(faults).toEqual([]);
});
