import { describe, expect, it } from "vitest";
import {
  formatDate,
  formatNumber,
  formatPercent,
  formatRelative,
  formatToman,
  initials,
  localizeDigits,
  normalizePersian,
  toLatinDigits,
  toPersianDigits,
  tomanToRials,
} from "./format";

describe("format", () => {
  it("converts digits both ways", () => {
    expect(toPersianDigits("0912 345 6789")).toBe("۰۹۱۲ ۳۴۵ ۶۷۸۹");
    expect(toLatinDigits("۰۹۱۲٣٤٥")).toBe("0912345");
    expect(localizeDigits(42, "en")).toBe("42");
    expect(localizeDigits(42, "fa")).toBe("۴۲");
  });

  it("shows Rials as Toman", () => {
    expect(formatToman({ amount: 150_000_000, currency: "IRR" }, "en")).toBe("15,000,000 Toman");
    expect(formatToman(150_000_000, "fa")).toBe("۱۵٬۰۰۰٬۰۰۰ تومان");
    expect(tomanToRials(15_000_000)).toBe(150_000_000);
  });

  it("formats numbers and percents per locale", () => {
    expect(formatNumber(1234, "en")).toBe("1,234");
    expect(formatPercent(0.31, "en")).toBe("31%");
    expect(formatPercent(0.31, "fa")).toContain("۳۱");
  });

  it("formats Jalali dates in Tehran time", () => {
    expect(formatDate("2026-10-22T10:00:00Z", "en", "long")).toContain("1405");
    expect(formatDate("2026-10-22T10:00:00Z", "fa", "long")).toContain("مهر");
  });

  it("formats relative times", () => {
    const now = new Date("2026-10-22T12:00:00Z");
    expect(formatRelative("2026-10-19T12:00:00Z", "en", now)).toBe("3 days ago");
    expect(formatRelative("2026-10-22T14:00:00Z", "en", now)).toBe("in 2 hours");
  });

  it("normalizes Arabic letters and digits for search", () => {
    expect(normalizePersian("علي  كريمي ۱۲")).toBe("علی کریمی 12");
  });

  it("builds initials", () => {
    expect(initials("Sara Ahmadi")).toBe("SA");
    expect(initials("نگار")).toBe("ن");
    expect(initials("رضا محمدی")).toBe("ر\u200Cم");
  });
});
