import { render } from "@testing-library/react";
import { UIProvider } from "@resana/ui/provider";
import { createTranslator, NextIntlClientProvider } from "next-intl";
import type { ReactElement } from "react";
import en from "@/i18n/messages/en.json";
import fa from "@/i18n/messages/fa.json";

export const MESSAGES = { fa, en } as const;

/** A next-intl translator like the one `getTranslations(namespace)` returns on the server. */
export function translator(namespace?: string, locale: "fa" | "en" = "fa") {
  return createTranslator({ locale, messages: MESSAGES[locale], namespace: namespace as never });
}

/** Render a client component with the app's providers (messages, locale, design-system context). */
export function renderUI(ui: ReactElement, locale: "fa" | "en" = "fa") {
  return render(
    <NextIntlClientProvider locale={locale} messages={MESSAGES[locale]} timeZone="Asia/Tehran">
      <UIProvider locale={locale}>{ui}</UIProvider>
    </NextIntlClientProvider>,
  );
}
