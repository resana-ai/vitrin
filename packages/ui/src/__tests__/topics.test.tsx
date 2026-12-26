import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { EmptyState } from "../empty-state";
import { SectionTitle } from "../section-title";
import { topicDevice, topicIcon } from "../topics";

const name = (text: string) => (topicIcon(text) as { displayName?: string } | null)?.displayName ?? null;

describe("the sign of a heading", () => {
  it.each([
    ["Days off", "روزهای تعطیل", "CalendarDays"],
    ["Interviews", "مصاحبه‌ها", "Mic"],
    ["Webhooks", "وب‌هوک‌ها", "Plug"],
    ["Compare two offers", "مقایسهٔ دو پیشنهاد", "GitCompareArrows"],
    ["Company closures", "تعطیلی‌های شرکت", "CalendarDays"],
    ["Settings", "تنظیمات", "Settings"],
    ["Members", "اعضا", "UsersRound"],
  ])("is the same in both languages: %s", (en, fa, icon) => {
    expect(name(en)).toBe(icon);
    expect(name(fa)).toBe(icon);
  });

  it("does not find a word inside another word", () => {
    expect(topicIcon("Display")).toBeNull();
    expect(topicIcon("Maintenance")).toBeNull();
    expect(topicIcon("سارا یوسفی")).toBeNull();
    expect(topicDevice("")).toBeNull();
  });

  it("is hidden from screen readers, and the page can set or remove it", () => {
    const html = renderToStaticMarkup(<SectionTitle as="h3">Settings</SectionTitle>);
    expect(html).toMatch(/^<h3/);
    expect(html).toContain('aria-hidden="true" class="section-sign"');
    expect(renderToStaticMarkup(<SectionTitle icon={false}>Settings</SectionTitle>)).not.toContain("svg");
  });

  it("an empty list shows a device and keeps its words", () => {
    const html = renderToStaticMarkup(<EmptyState product="vitrin" title="هنوز رزومه‌ای ندارید" />);
    expect(html).toContain("iso-scene");
    expect(html).toContain("هنوز رزومه‌ای ندارید");
  });
});
