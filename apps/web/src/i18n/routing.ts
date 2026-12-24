import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["fa", "en"],
  defaultLocale: "fa",
  localePrefix: "as-needed",
  // Persian first: many users in Iran browse with an English-language OS, so the browser's
  // Accept-Language must not move them to /en. English is chosen explicitly with the switcher.
  localeDetection: false,
});

export type Locale = (typeof routing.locales)[number];
