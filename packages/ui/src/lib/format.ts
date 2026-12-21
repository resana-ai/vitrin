/**
 * Display formatting for Persian-first products (Engineering Handbook §7.7):
 * Jalali dates via Intl's persian calendar, Persian digits in Persian text, money shown in Toman.
 * The API always speaks ISO 8601 UTC and integer Rials: {"amount": 150000000, "currency": "IRR"}.
 */

export type Locale = "fa" | "en";

export interface Money {
  amount: number;
  currency: "IRR";
}

const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";

/** 0-9 → ۰-۹ (leaves every other character untouched). */
export function toPersianDigits(value: string | number): string {
  return String(value).replace(/[0-9]/g, (d) => PERSIAN_DIGITS[Number(d)] as string);
}

/** ۰-۹ and ٠-٩ → 0-9; use before parsing anything a person typed. */
export function toLatinDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (d) => String(PERSIAN_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(ARABIC_DIGITS.indexOf(d)));
}

/** Locale-aware digits: Persian digits in `fa`, Latin in `en`. */
export function localizeDigits(value: string | number, locale: Locale): string {
  return locale === "fa" ? toPersianDigits(value) : String(value);
}

const intlLocale = (locale: Locale): string => (locale === "fa" ? "fa-IR" : "en-US");

export function formatNumber(value: number, locale: Locale = "fa", options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(intlLocale(locale), options).format(value);
}

export function formatPercent(ratio: number, locale: Locale = "fa", digits = 0): string {
  return new Intl.NumberFormat(intlLocale(locale), {
    style: "percent",
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  }).format(ratio);
}

/** Rials → "۱۵٬۰۰۰٬۰۰۰ تومان" / "15,000,000 Toman". Fractions of a Toman are dropped. */
export function formatToman(money: Money | number, locale: Locale = "fa"): string {
  const rials = typeof money === "number" ? money : money.amount;
  const toman = Math.trunc(rials / 10);
  return `${formatNumber(toman, locale)} ${locale === "fa" ? "تومان" : "Toman"}`;
}

/** Toman typed in a form → integer Rials for the API. */
export function tomanToRials(toman: number): number {
  return Math.round(toman) * 10;
}

const TEHRAN = "Asia/Tehran";

export type DateStyle = "short" | "medium" | "long" | "full";

/** Jalali date in Tehran time; `en` shows Jalali months in English (Mehr 1405). */
export function formatDate(value: string | Date, locale: Locale = "fa", style: DateStyle = "medium"): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat(`${intlLocale(locale)}-u-ca-persian`, {
    dateStyle: style,
    timeZone: TEHRAN,
  }).format(date);
}

export function formatDateTime(value: string | Date, locale: Locale = "fa"): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat(`${intlLocale(locale)}-u-ca-persian`, {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: TEHRAN,
    hourCycle: "h23",
  }).format(date);
}

export function formatTime(value: string | Date, locale: Locale = "fa"): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat(intlLocale(locale), {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TEHRAN,
    hourCycle: "h23",
  }).format(date);
}

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 365 * 24 * 3600],
  ["month", 30 * 24 * 3600],
  ["week", 7 * 24 * 3600],
  ["day", 24 * 3600],
  ["hour", 3600],
  ["minute", 60],
  ["second", 1],
];

/** "۳ روز پیش" / "in 2 hours". */
export function formatRelative(value: string | Date, locale: Locale = "fa", now: Date = new Date()): string {
  const date = typeof value === "string" ? new Date(value) : value;
  const seconds = Math.round((date.getTime() - now.getTime()) / 1000);
  const rtf = new Intl.RelativeTimeFormat(intlLocale(locale), { numeric: "auto" });
  for (const [unit, size] of UNITS) {
    if (Math.abs(seconds) >= size || unit === "second") {
      return rtf.format(Math.round(seconds / size), unit);
    }
  }
  return rtf.format(0, "second");
}

/** Persian text normalization for search and comparison (ي→ی، ك→ک، ZWNJ kept, digits Latin). */
export function normalizePersian(text: string): string {
  return toLatinDigits(text)
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[\u064B-\u0652]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Initials for avatars: first letter of the first two words (works for Persian and Latin). */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters = parts.slice(0, 2).map((p) => Array.from(p)[0] ?? "");
  return letters.join(parts.length > 1 && /[\u0600-\u06FF]/.test(name) ? "\u200C" : "").toUpperCase();
}
