"use client";

import { Direction } from "radix-ui";
import { createContext, type ReactNode, useContext } from "react";
import type { Locale } from "./lib/format";

/** Strings the design system renders itself; products pass their own copy for everything else. */
const MESSAGES = {
  fa: {
    close: "بستن",
    loading: "در حال بارگذاری…",
    loadMore: "بیشتر",
    noMore: "همه نمایش داده شد",
    copy: "کپی",
    copied: "کپی شد",
    today: "امروز",
    clear: "پاک کردن",
    previousMonth: "ماه قبل",
    nextMonth: "ماه بعد",
    pickDate: "انتخاب تاریخ",
    openMenu: "باز کردن منو",
    navigation: "ناوبری",
    themeLight: "روشن",
    themeDark: "تیره",
    themeSystem: "مطابق دستگاه",
    theme: "پوسته",
    language: "زبان",
    products: "محصولات رسانا",
    dropFile: "فایل را این‌جا رها کنید یا",
    browse: "انتخاب کنید",
    remove: "حذف",
    maxSize: "حداکثر",
    search: "جست‌وجو",
    required: "الزامی",
    optional: "اختیاری",
    moveTo: "انتقال به",
    step: "مرحله",
    of: "از",
    skipToContent: "رفتن به محتوای اصلی",
    notification: "اعلان",
    // Radix puts the shortcut (F8) in place of {hotkey}
    notifications: "اعلان‌ها ({hotkey})",
  },
  en: {
    close: "Close",
    loading: "Loading…",
    loadMore: "Load more",
    noMore: "That's everything",
    copy: "Copy",
    copied: "Copied",
    today: "Today",
    clear: "Clear",
    previousMonth: "Previous month",
    nextMonth: "Next month",
    pickDate: "Pick a date",
    openMenu: "Open menu",
    navigation: "Navigation",
    themeLight: "Light",
    themeDark: "Dark",
    themeSystem: "System",
    theme: "Theme",
    language: "Language",
    products: "Resana products",
    dropFile: "Drop a file here or",
    browse: "browse",
    remove: "Remove",
    maxSize: "max",
    search: "Search",
    required: "Required",
    optional: "Optional",
    moveTo: "Move to",
    step: "Step",
    of: "of",
    skipToContent: "Skip to main content",
    notification: "Notification",
    notifications: "Notifications ({hotkey})",
  },
} as const;

export type UIMessageKey = keyof (typeof MESSAGES)["fa"];

interface UIContextValue {
  locale: Locale;
  dir: "rtl" | "ltr";
  t: (key: UIMessageKey) => string;
}

const UIContext = createContext<UIContextValue>({
  locale: "fa",
  dir: "rtl",
  t: (key) => MESSAGES.fa[key],
});

export function UIProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  const value: UIContextValue = {
    locale,
    dir: locale === "fa" ? "rtl" : "ltr",
    t: (key) => MESSAGES[locale][key],
  };
  // Radix needs the direction for menus, selects and tabs to open and navigate correctly in RTL.
  return (
    <UIContext value={value}>
      <Direction.Provider dir={value.dir}>{children}</Direction.Provider>
    </UIContext>
  );
}

export function useUI(): UIContextValue {
  return useContext(UIContext);
}
