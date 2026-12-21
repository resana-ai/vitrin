"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "./button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "./dropdown-menu";
import { useUI } from "./provider";

export type ThemePreference = "light" | "dark" | "system";

export const THEME_COOKIE = "resana_theme";

/**
 * Inline script for <head>: applies the saved theme before first paint (no flash of the wrong theme).
 * The server already renders data-theme for explicit choices; this resolves "system".
 */
export const themeScript = `(function(){try{var m=document.cookie.match(/(?:^|; )${THEME_COOKIE}=(light|dark|system)/);var p=m?m[1]:"dark";var d=p==="dark"||(p==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.dataset.theme=d?"dark":"light";}catch(e){}})();`;

function apply(pref: ThemePreference) {
  const dark = pref === "dark" || (pref === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  document.cookie = `${THEME_COOKIE}=${pref}; path=/; max-age=31536000; samesite=lax`;
}

/** Light / dark / system menu. Remembers the choice in a cookie so the server renders it next time. */
export function ThemeToggle({ initial = "dark" }: { initial?: ThemePreference }) {
  const { t } = useUI();
  const [pref, setPref] = useState<ThemePreference>(initial);

  useEffect(() => {
    const value = document.cookie
      .split("; ")
      .find((item) => item.startsWith(THEME_COOKIE + "="))
      ?.split("=")[1];
    if (value === "system" || value === "dark" || value === "light") setPref(value);
  }, []);

  useEffect(() => {
    if (pref !== "system") return;
    const media = matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => apply("system");
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [pref]);

  const Icon = pref === "dark" ? Moon : pref === "light" ? Sun : Monitor;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={t("theme")}>
          <Icon />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuRadioGroup
          value={pref}
          onValueChange={(value) => {
            const next = value as ThemePreference;
            setPref(next);
            apply(next);
          }}
        >
          <DropdownMenuRadioItem value="light">
            <Sun /> {t("themeLight")}
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="dark">
            <Moon /> {t("themeDark")}
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="system">
            <Monitor /> {t("themeSystem")}
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
