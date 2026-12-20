"use client";

import { Languages } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { Button } from "./button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "./dropdown-menu";
import { useUI } from "./provider";

export interface LocaleOption {
  locale: "fa" | "en";
  /** The same page in that locale (apps build it with next-intl's pathname helpers). */
  href: string;
}

const subscribeHydration = () => () => undefined;
const NAMES = { fa: "فارسی", en: "English" } as const;

/** A locale change stays on the same filtered page. Never attach this
 * address's parameters to a different route, a provider URL or a custom link. */
function localizedPage(href: string, current: string | null) {
  if (!current || !href.startsWith("/") || href.startsWith("//")) return href;
  const from = new URL(current);
  const to = new URL(href, from);
  const path = (value: string) => value.replace(/^\/(?:fa|en)(?=\/|$)/, "").replace(/\/$/, "");
  if (from.origin !== to.origin || path(from.pathname) !== path(to.pathname)) return href;
  if (to.search || to.hash) return href;
  return href + from.search + from.hash;
}

export function LocaleSwitcher({ options }: { options: LocaleOption[] }) {
  const { locale, t } = useUI();
  const [current, setCurrent] = useState<string | null>(null);
  // Server HTML appears before the popup handlers on a slow connection.
  const ready = useSyncExternalStore(subscribeHydration, () => true, () => false);
  const alternate = options.find((option) => option.locale !== locale && /^\/(?![\\/])/.test(option.href));
  return (
    <>
      <DropdownMenu
        onOpenChange={(open) => {
          // Closing on selection happens before the browser follows the link.
          // Keep the address intact until the next time the menu is opened.
          if (open) setCurrent(window.location.href);
        }}
      >
        <DropdownMenuTrigger asChild disabled={!ready}>
          <Button variant="ghost" size="icon" aria-label={t("language")}>
            <Languages />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          {options.map((option) => (
            <DropdownMenuItem key={option.locale} asChild disabled={option.locale === locale}>
              <a href={localizedPage(option.href, current)} lang={option.locale} hrefLang={option.locale}>
                {NAMES[option.locale]}
              </a>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      {alternate && (
        <noscript>
          <a
            className="inline-flex min-h-11 min-w-11 items-center justify-center"
            href={alternate.href}
            hrefLang={alternate.locale}
            lang={alternate.locale}
          >
            {NAMES[alternate.locale]}
          </a>
        </noscript>
      )}
    </>
  );
}
