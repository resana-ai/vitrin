import { expect, test } from "@playwright/test";
import { look, newPerson } from "./support";

// The API stands still while a page is asked for, then goes on. API_PID is the process that may be stopped for it.
const pid = Number(process.env.API_PID);
test.skip(!pid, "needs API_PID");
test.setTimeout(180_000);
test.afterEach(() => {
  process.kill(pid, "SIGCONT");
});

test("after a server error, 'try again' asks the server again", async ({ browser }) => {
  const page = await newPerson(browser, "سارا یوسفی", "/shares");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const title = await page.getByRole("heading", { level: 1 }).innerText();
  process.kill(pid, "SIGSTOP");
  await page.goto("/shares", { waitUntil: "commit" });
  const again = page.getByRole("alert").getByRole("button", { name: "دوباره امتحان کنید" });
  await expect(again).toBeVisible({ timeout: 60_000 });
  await expect(page.getByRole("alert").getByRole("heading", { level: 1 })).toBeVisible();
  process.kill(pid, "SIGCONT");
  await look(page, "fa-error");
  await again.click();
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible({ timeout: 30_000 });
  await expect(again).toBeHidden();
});
