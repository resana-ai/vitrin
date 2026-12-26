import { type Browser, expect, type Page } from "@playwright/test";
import { toLatinDigits } from "@resana/ui/format";
import { violations } from "./axe";

export const CORE = process.env.CORE_URL ?? "http://localhost:8080";
const MAILPIT = process.env.MAILPIT_URL ?? "http://localhost:8025";

/** Core localizes the plain-text message to the language chosen at sign-up. */
export function verificationCode(text: unknown): string {
  if (typeof text !== "string") return "";
  return /(?<![\p{L}\p{N}_])\d{6}(?![\p{L}\p{N}_])/u.exec(toLatinDigits(text))?.[0] ?? "";
}

/** The six-digit code Core mailed to an address. */
async function mailedCode(address: string): Promise<string> {
  let code = "";
  await expect
    .poll(
      async () => {
        const found = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:${address}`)}`).then((r) => r.json());
        const id = found.messages?.[0]?.ID;
        if (!id) return "";
        const mail = await fetch(`${MAILPIT}/api/v1/message/${id}`).then((r) => r.json());
        code = verificationCode(mail.Text);
        return code;
      },
      { timeout: 20_000 },
    )
    .toMatch(/^\d{6}$/);
  return code;
}

/** The text of the newest mail to an address; waits for it unless told not to. */
export async function mailTo(address: string, seconds = 30): Promise<string> {
  for (let i = 0; ; i++) {
    const found = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:${address}`)}`).then((r) => r.json());
    const id = found.messages?.[0]?.ID;
    if (id) return (await fetch(`${MAILPIT}/api/v1/message/${id}`).then((r) => r.json())).Text ?? "";
    if (i >= seconds) return "";
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
}

/** Somebody new: signs up on Core from this app's own sign-in link and comes back signed in. */
export async function newPerson(browser: Browser, name: string, path: string): Promise<Page> {
  const context = await browser.newContext({ locale: "fa-IR", timezoneId: "Asia/Tehran", viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  page.on("pageerror", (error) => faults.push(`${name}: script error ${error.message}`));
  const email = `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}@resana.test`;
  await page.goto(`/api/auth/login?returnTo=${encodeURIComponent(path)}`);
  await page.locator('a[href^="/signup"]').first().click();
  await page.locator("#name").fill(name);
  await page.locator("#email").fill(email);
  await page.locator("#password").fill(`Synthetic-${Math.random().toString(36).slice(2)}-9!`);
  await page.locator('input[name="accept"]').check();
  await page.locator('form[action="/signup"] button[type="submit"]').click();
  const boxes = page.locator(".code-inputs input");
  await expect(boxes.first()).toBeVisible();
  await boxes.first().click();
  await page.keyboard.type(await mailedCode(email), { delay: 30 });
  await page.waitForURL(`**${path}`);
  return page;
}

/** Somebody with an account signs in on Core from this app's own sign-in link. */
export async function signedIn(browser: Browser, email: string, password: string, path: string): Promise<Page> {
  const context = await browser.newContext({ locale: "fa-IR", timezoneId: "Asia/Tehran", viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  page.on("pageerror", (error) => faults.push(`${path}: script error ${error.message}`));
  await page.goto(`/api/auth/login?returnTo=${encodeURIComponent(path)}`);
  await page.locator("#email").fill(email);
  await page.locator("#password").fill(password);
  await page.locator('form[action="/signin"] button[type="submit"]').click();
  await page.waitForURL(`**${path}`);
  return page;
}

/** What was wrong on the pages seen so far; the last test of a journey expects it to be empty. */
export const faults: string[] = [];

/** The page as people get it: a heading, no sideways scrolling, no accessibility violation; a picture when SHOTS is set. */
export async function look(page: Page, name: string) {
  await expect(page.locator("h1").first()).toBeVisible();
  // a message of the last action would lie over the page in the picture
  if (process.env.SHOTS) await expect(page.locator("li[data-swipe-direction]")).toHaveCount(0, { timeout: 8000 });
  await page.waitForTimeout(250); // entry transitions change contrast while they run
  for (const violation of await violations(page)) faults.push(`${name}: ${violation}`);
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (wide > 0) faults.push(`${name}: scrolls sideways by ${wide}px`);
  // said at once: a run that is cut off never reaches the test that reports them all
  const own = faults.filter((fault) => fault.startsWith(`${name}: `));
  console.log(own.length ? own.map((fault) => `FAULT ${fault}`).join("\n") : `clean ${name}`);
  if (!process.env.SHOTS) return;
  await page.evaluate(() => (window.scrollTo(0, 0), (document.activeElement as HTMLElement | null)?.blur())); // else a header that stays on top is drawn in the middle
  // the shell scrolls inside itself, so the picture needs a window as tall as the page
  const size = page.viewportSize()!;
  const extra = await page.evaluate(() => {
    let most = 0;
    for (let at = document.querySelector("h1")?.parentElement ?? null; at && at !== document.body; at = at.parentElement)
      if (/auto|scroll/.test(getComputedStyle(at).overflowY)) most = Math.max(most, at.scrollHeight - at.clientHeight);
    return most;
  });
  if (extra) await page.setViewportSize({ ...size, height: Math.min(4000, size.height + extra) });
  await page.screenshot({ path: `${process.env.SHOTS}/${name}.png`, fullPage: true });
  if (extra) await page.setViewportSize(size);
}

/** Presses the submit button of the form that holds a field. */
export const submit = (page: Page, field: string) => page.locator("form", { has: page.locator(`[name="${field}"]`) }).locator('button[type="submit"]').last().click();
