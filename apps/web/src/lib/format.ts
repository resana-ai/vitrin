import {
  formatDate,
  formatDateTime,
  formatNumber,
  formatPercent,
  formatTime,
  type Locale,
  localizeDigits,
} from "@resana/ui/format";

const MONTHS = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"];

/** One object with every display formatter for a locale (Persian digits, Jalali dates). */
export function formatter(locale: string) {
  const l: Locale = locale === "en" ? "en" : "fa";
  return {
    locale: l,
    number: (value: number) => formatNumber(value, l),
    percent: (ratio: number | null | undefined, digits = 0) => (ratio == null ? "—" : formatPercent(ratio, l, digits)),
    date: (iso: string | null | undefined) => (iso ? formatDate(iso, l) : "—"),
    dateTime: (iso: string | null | undefined) => (iso ? formatDateTime(iso, l) : "—"),
    time: (iso: string | null | undefined) => (iso ? formatTime(iso, l) : "—"),
    /** "سه‌شنبه ۱۲ تیر" */
    day: (iso: string) =>
      new Intl.DateTimeFormat(l === "fa" ? "fa-IR" : "en-US-u-ca-persian", {
        weekday: "long",
        day: "numeric",
        month: "long",
        timeZone: "Asia/Tehran",
      }).format(new Date(iso)),
    /** "وقت ایران" for Asia/Tehran */
    zone: (zone: string) =>
      new Intl.DateTimeFormat(l === "fa" ? "fa-IR" : "en-GB", { timeZone: zone, timeZoneName: "longGeneric" })
        .formatToParts(new Date())
        .find((part) => part.type === "timeZoneName")?.value ?? zone,
    /** A résumé date: "2022-06" → "خرداد ۱۴۰۱", "2022" stays a year, words stay as written. */
    month: (value: string | null | undefined) => {
      const found = /^(\d{4})(?:-(\d{1,2}))?(?:-\d{1,2})?$/.exec((value ?? "").trim());
      if (!found) return localizeDigits((value ?? "").trim(), l);
      const [, year, month] = found;
      if (!month) return localizeDigits(year!, l);
      // a year before 1600 was written in the Persian calendar already
      if (Number(year) < 1600) return l === "fa" && MONTHS[Number(month) - 1] ? localizeDigits(`${MONTHS[Number(month) - 1]} ${year}`, l) : `${year}/${month}`;
      const parts = new Intl.DateTimeFormat(l === "fa" ? "fa-IR" : "en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).formatToParts(
        new Date(Date.UTC(Number(year), Number(month) - 1, 15)),
      );
      const part = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
      // Persian says the month first; the browser's own order for fa-IR does not
      return `${part("month")} ${part("year")}`;
    },
    digits: (value: string | number) => localizeDigits(value, l),
    /** A short list on one line, with the comma of the language. */
    list: (items: readonly (string | null | undefined)[]) =>
      [...new Set(items.filter((item): item is string => Boolean(item)))].join(l === "fa" ? "، " : ", "),
  };
}

export type Formatter = ReturnType<typeof formatter>;
