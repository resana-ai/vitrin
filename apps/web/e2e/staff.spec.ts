import { expect, test } from "@playwright/test";
import { faults, look, newPerson, signedIn, submit } from "./support";

/** Needs an account Core knows as Resana staff: STAFF_EMAIL and STAFF_PASSWORD. */
const { STAFF_EMAIL, STAFF_PASSWORD } = process.env;

test("staff answer a request, and everybody else finds no console", async ({ browser }) => {
  test.skip(!STAFF_EMAIL || !STAFF_PASSWORD, "no staff account given");
  const person = await newPerson(browser, "مریم احمدی", "/support");
  const subject = `پرسش دربارهٔ لینک‌ها ${Date.now().toString(36)}`;
  await person.locator('[name="email"]').fill("maryam@example.com");
  await person.locator('[name="subject"]').fill(subject);
  await person.locator('[name="message"]').fill("لینکی که دیروز ساختم تا چه زمانی باز می‌ماند؟");
  await submit(person, "subject");
  await expect(person.getByText(subject)).toBeVisible();
  await person.goto("/console");
  await expect(person.getByText("پنل تیم رسانا")).toHaveCount(0);

  const staff = await signedIn(browser, STAFF_EMAIL!, STAFF_PASSWORD!, "/console");
  await expect(staff.getByText(subject)).toBeVisible();
  await look(staff, "console");
  const form = staff.locator("form", { has: staff.locator('[name="answer"]') });
  const mine = staff.locator("div", { has: staff.getByRole("heading", { name: subject }) }).locator(form).last();
  await mine.locator('[name="answer"]').fill("تا تاریخی که کنار لینک نوشته شده است. هر زمان بخواهید می‌توانید آن را ببندید.");
  await mine.locator('button[type="submit"]').click();
  await expect(staff.getByText(subject)).toHaveCount(0);
  await staff.goto("/console?view=reports");
  await look(staff, "console-reports");
  await staff.goto("/console?view=suspended");
  await look(staff, "console-suspended");
  await person.goto("/support");
  await expect(person.getByText("تا تاریخی که کنار لینک نوشته شده است")).toBeVisible();
  await look(person, "support-answered");
  await staff.context().close();
  await person.context().close();
  expect(faults).toEqual([]);
});
