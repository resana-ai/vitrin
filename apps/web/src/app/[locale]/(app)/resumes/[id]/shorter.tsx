"use client";

import { Button } from "@resana/ui/button";
import { Card } from "@resana/ui/card";
import { SectionTitle } from "@resana/ui/section-title";
import { EyeOff } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { shorter } from "@/lib/onepage";
import type { Content, Lang } from "@/lib/resume";

/** While the résumé runs over one page: what could go or be shorter, each with its reason and the person's yes. */
export function Shorter({ content, lang, pages, change, onWrite }: { content: Content; lang: Lang; pages: number; change: (make: (content: Content) => Content) => void; onWrite: (at: string) => void }) {
  const t = useTranslations("shorter");
  const [passed, setPassed] = useState<string[]>([]);
  const [today] = useState(() => new Date());
  if (pages < 2) return null;
  const hints = shorter(content, lang, today).filter((hint) => !passed.includes(`${hint.id}|${hint.line ?? ""}`));
  if (!hints.length) return null;
  return (
    <Card className="grid gap-3 p-5" data-shorter={hints.length}>
      <SectionTitle className="font-semibold">{t("title", { n: pages })}</SectionTitle>
      <p className="text-sm text-muted">{t("body")}</p>
      <ul className="divide-y divide-line">
        {hints.slice(0, 5).map((hint) => (
          <li key={`${hint.id}|${hint.line ?? ""}`} className="grid gap-2 py-3 text-sm">
            <p>{t(`hints.${hint.kind}`, { about: hint.about, years: hint.years ?? 0, words: hint.words ?? 0 })}</p>
            {hint.line ? (
              <p dir="auto" className="border-s-2 border-line-strong ps-3 text-muted">
                {hint.line}
              </p>
            ) : null}
            <div className="flex flex-wrap gap-2">
              {hint.hide ? (
                <Button size="sm" variant="outline" onClick={() => change(hint.hide!)}>
                  <EyeOff aria-hidden /> {t("takeOff")}
                </Button>
              ) : (
                <Button size="sm" variant="outline" onClick={() => onWrite(hint.at!)}>
                  {t("shorten")}
                </Button>
              )}
              <Button size="sm" variant="ghost" onClick={() => setPassed((list) => [...list, `${hint.id}|${hint.line ?? ""}`])}>
                {t("leave")}
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}
