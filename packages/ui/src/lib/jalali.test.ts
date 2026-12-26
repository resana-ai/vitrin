import { describe, expect, it } from "vitest";
import {
  isLeapJalaliYear,
  isoToJalali,
  jalaliMonthLength,
  jalaliToIso,
  jalaliWeekday,
  toGregorian,
  toJalali,
  todayIsoInTehran,
} from "./jalali";

/** ICU's persian calendar as the oracle. */
function icu(iso: string): [number, number, number] {
  const parts = new Intl.DateTimeFormat("en-US-u-ca-persian-nu-latn", {
    timeZone: "UTC",
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(new Date(`${iso}T12:00:00Z`));
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return [get("year"), get("month"), get("day")];
}

describe("jalali", () => {
  it("knows Nowruz", () => {
    expect(toJalali(2026, 3, 21)).toEqual({ jy: 1405, jm: 1, jd: 1 });
    expect(toGregorian(1404, 1, 1)).toEqual({ gy: 2025, gm: 3, gd: 21 });
    expect(jalaliToIso(1405, 7, 30)).toBe("2026-10-22");
  });

  it("agrees with ICU for every day from 2019 to 2031", () => {
    const start = Date.UTC(2019, 0, 1);
    for (let day = 0; day < 365 * 12 + 3; day += 1) {
      const iso = new Date(start + day * 86_400_000).toISOString().slice(0, 10);
      const { jy, jm, jd } = isoToJalali(iso);
      expect([jy, jm, jd], iso).toEqual(icu(iso));
      expect(jalaliToIso(jy, jm, jd)).toBe(iso);
    }
  });

  it("has the right month lengths and leap years", () => {
    expect(isLeapJalaliYear(1403)).toBe(true);
    expect(isLeapJalaliYear(1404)).toBe(false);
    expect(jalaliMonthLength(1403, 12)).toBe(30);
    expect(jalaliMonthLength(1404, 12)).toBe(29);
    expect(jalaliMonthLength(1404, 6)).toBe(31);
    expect(jalaliMonthLength(1404, 7)).toBe(30);
  });

  it("starts the week on Saturday", () => {
    // 1405/07/30 = Thursday 2026-10-22 → index 5 (Sa=0 … Fr=6)
    expect(jalaliWeekday(1405, 7, 30)).toBe(5);
    expect(jalaliWeekday(1405, 1, 1)).toBe(0); // Nowruz 1405 is a Saturday
  });

  it("returns today's date in Tehran", () => {
    // 2026-10-21T21:00Z is already 00:30 on the 22nd in Tehran (UTC+3:30)
    expect(todayIsoInTehran(new Date("2026-10-21T21:00:00Z"))).toBe("2026-10-22");
  });

  it("rejects years outside the algorithm range", () => {
    expect(() => toGregorian(4000, 1, 1)).toThrow(RangeError);
  });
});
