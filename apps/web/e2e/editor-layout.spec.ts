import { expect, type Locator, test } from "@playwright/test";
import en from "../src/i18n/messages/en.json" with { type: "json" };
import fa from "../src/i18n/messages/fa.json" with { type: "json" };
import { newPerson, submit } from "./support";

async function checkBounds(control: Locator, width: number, minWidth: number, minHeight = 0) {
  await expect(control).toBeVisible();
  await expect.poll(() => control.evaluate((el, limits) => {
    const rect = el.getBoundingClientRect();
    // The primary button's decorative ::before sits 130% outside the button.
    // In RTL this affects scrollWidth. Measure the visible text and SVG instead.
    let contentsFit = el.scrollWidth <= el.clientWidth + 1;
    if (el.matches("a.btn-primary")) {
      const range = document.createRange();
      range.selectNodeContents(el);
      const pieces = [...range.getClientRects()].filter((piece) => piece.width > 0);
      contentsFit = pieces.length >= 2 && pieces.every((piece) =>
        piece.left >= rect.left - 1 && piece.right <= rect.right + 1
        && piece.top >= rect.top - 1 && piece.bottom <= rect.bottom + 1);
    }
    const fits = rect.left >= -1 && rect.right <= limits.width + 1
      && rect.width >= limits.minWidth - 0.1 && rect.height >= limits.minHeight - 0.1
      && contentsFit;
    return fits ? "ok" : [el.tagName, rect.left, rect.width, rect.height, el.clientWidth, el.scrollWidth].join(" ");
  }, { width, minWidth, minHeight })).toBe("ok");
}

test("a long title leaves room to read, change and save language levels", async ({ browser }) => {
  test.setTimeout(120_000);
  const page = await newPerson(browser, "Dana Example", "/resumes");
  try {
    for (const lang of ["en", "fa"] as const) {
      const { editor, resumes } = lang === "en" ? en : fa;
      const title = (lang === "en" ? "AccessibilityDesigner" : "طراح‌دسترس‌پذیری").repeat(4);
      const language = lang === "en" ? "Spanish" : "اسپانیایی";
      const path = lang === "en" ? "/en/resumes" : "/resumes";
      await page.goto(path + "/new");
      await page.locator('input[name="title"]').first().fill(title);
      await submit(page, "title");
      await page.waitForURL(/\/resumes\/[a-f0-9-]{36}$/);
      await expect(page.locator("html")).toHaveAttribute("lang", lang);
      const jobs = page.locator("#section-experience");
      await jobs.getByRole("button", { name: editor.add.experience }).click();
      await jobs.getByRole("textbox", { name: editor.fields.position }).fill(title);
      await jobs.getByRole("button", { name: editor.takeOff.replace("{name}", title) }).click();
      const languages = page.locator("#section-languages");
      await languages.getByRole("button", { name: editor.add.languages }).click();
      const field = languages.getByRole("textbox");
      const level = languages.getByRole("combobox");
      await field.fill(language);
      await field.press("Tab");
      await expect(level).toBeFocused();
      await level.selectOption("advanced");
      await expect(page.getByRole("status", { name: editor.saveStatus })).toHaveText(editor.saved, { timeout: 20_000 });
      await page.reload();
      await expect(field).toHaveValue(language);
      await expect(level).toHaveValue("advanced");
      const show = jobs.getByRole("button", { name: editor.putBack.replace("{name}", title) });
      for (const width of [1440, 1280, 768, 375, 320]) {
        await test.step(`${lang} editor at ${width}px`, async () => {
          await page.setViewportSize({ width, height: 900 });
          await page.evaluate(() => document.fonts.ready.then(() => undefined));
          await checkBounds(page.getByRole("heading", { level: 1, name: title }), width, 48);
          const links = page.locator('[data-slot="page-header"] a');
          await expect(links).toHaveCount(4);
          for (const link of await links.all()) await checkBounds(link, width, 44);
          await checkBounds(jobs.getByRole("heading", { name: title }), width, 80);
          await checkBounds(show, width, width <= 375 ? 44 : 32);
          await checkBounds(field, width, 140);
          await checkBounds(level, width, 150);
          for (const button of await languages.locator("li button").all()) {
            await checkBounds(button, width, width <= 375 ? 44 : 32, width <= 375 ? 44 : 32);
          }
        });
      }
      await page.goto(path);
      await checkBounds(page.getByRole("link", { name: title, exact: true }), 320, 80, 44);
      for (const [key, label] of Object.entries({ file: resumes.file, copy: resumes.copy, remove: resumes.remove })) {
        const action = page.getByRole(key === "file" ? "link" : "button", { name: label.replace("{title}", title), exact: true });
        await checkBounds(action, 320, 44, 44);
        await expect(action.locator("svg[aria-hidden=true]")).toHaveCount(1);
      }
    }
  } finally {
    await page.context().close();
  }
});
