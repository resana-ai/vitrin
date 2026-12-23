"use client";

import { RotateCcw } from "lucide-react";
import { Alert } from "@resana/ui/alert";
import { Badge } from "@resana/ui/badge";
import { Button } from "@resana/ui/button";
import { Card } from "@resana/ui/card";
import { Progress } from "@resana/ui/progress";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState, useTransition } from "react";
import { AppLink } from "@/components/app-link";
import { formatter } from "@/lib/format";
import { analyzeResume } from "@/lib/mutations";
import { type Content, place } from "@/lib/resume";
import type { Analysis } from "@/lib/types";
import { ByJob } from "./by-job";

const TONE = { high: "danger", medium: "warning", low: "neutral" } as const;

/** The rule-based check of the saved résumé: a score, its parts, and what to change with a way to get there. */
export function Check({ id, ready, content, onWrite }: { id: string; ready: boolean; content: Content; onWrite: (at: string) => void }) {
  const t = useTranslations("check");
  const f = formatter(useLocale());
  const [result, setResult] = useState<Analysis | null>(null);
  const [problem, setProblem] = useState("");
  const [pending, start] = useTransition();
  const run = () =>
    start(async () => {
      const answer = await analyzeResume(id);
      setProblem(answer.ok ? "" : answer.error.title);
      if (answer.ok && answer.data) setResult(answer.data);
    });
  useEffect(() => {
    if (ready && !result && !pending && !problem) run();
    // once when the panel opens; after that the person asks for a new check
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  const where = (field: string) => {
    const { section, row, line } = place(field);
    const name = t.has(`places.${section}`) ? t(`places.${section}`) : "";
    return [name, row === undefined ? "" : f.number(row + 1), line === undefined ? "" : t("line", { n: line + 1 })].filter(Boolean).join(" ");
  };
  const go = (field: string) => {
    const { section, row } = place(field);
    onWrite(row === undefined || !document.getElementById(`${section}-${row}`) ? `section-${section}` : `${section}-${row}`);
  };

  if (problem) return <Alert tone="danger" title={problem} action={<Button size="sm" variant="outline" onClick={run}><RotateCcw aria-hidden /> {t("again")}</Button>} />;
  if (!result) return <Card className="p-6 text-sm text-muted" role="status">{t("running")}</Card>;
  return (
    <div className="grid gap-4">
      <Card className="grid gap-5 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-3xl font-bold tabular-nums">
            {f.number(result.score)} <span className="text-base font-normal text-muted">{t("of")}</span>
          </p>
          <Button size="sm" variant="outline" loading={pending} disabled={!ready} onClick={run}>
            <RotateCcw aria-hidden /> {t("again")}
          </Button>
        </div>
        <div className="grid gap-3">
          {Object.entries(result.category_scores).map(([name, score]) =>
            score === null ? null : <Progress key={name} size="sm" label={t.has(`parts.${name}`) ? t(`parts.${name}`) : name} value={score} valueText={f.number(score)} />,
          )}
        </div>
        {result.findings.length ? (
          <ul className="divide-y divide-line border-t border-line">
            {result.findings.map((finding, i) => (
              <li key={i} className="grid gap-1 py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={TONE[finding.severity]}>{t(`severity.${finding.severity}`)}</Badge>
                  <button type="button" onClick={() => go(finding.field)} className="min-h-6 text-sm text-muted underline underline-offset-4 hover:text-fg">
                    {where(finding.field)}
                  </button>
                </div>
                <p className="text-sm">{t.has(`findings.${finding.type}`) ? t(`findings.${finding.type}`) : t("findings.other")}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="border-t border-line pt-4 text-sm">{t("clean")}</p>
        )}
        <AppLink href="/scoring" className="text-sm text-muted underline underline-offset-4 hover:text-fg">
          {t("how")}
        </AppLink>
      </Card>
      <ByJob content={content} onWrite={onWrite} />
    </div>
  );
}
