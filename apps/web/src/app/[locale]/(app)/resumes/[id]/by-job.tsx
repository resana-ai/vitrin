"use client";

import { Button } from "@resana/ui/button";
import { Card } from "@resana/ui/card";
import { Field } from "@resana/ui/field";
import { NativeSelect } from "@resana/ui/select";
import { Check, Minus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { JOB_TYPES, type JobType, pointsFor } from "@/lib/jobtype";
import type { Content } from "@/lib/resume";

/** What readers in one kind of work look for, and whether it stands in the résumé. */
export function ByJob({ content, onWrite }: { content: Content; onWrite: (at: string) => void }) {
  const t = useTranslations("byJob");
  const [type, setType] = useState<JobType | "">("");
  return (
    <Card className="grid gap-4 p-5">
      <Field label={t("title")}>
        <NativeSelect value={type} onChange={(event) => setType(event.target.value as JobType | "")}>
          <option value="">{t("choose")}</option>
          {JOB_TYPES.map((name) => (
            <option key={name} value={name}>
              {t(`types.${name}`)}
            </option>
          ))}
        </NativeSelect>
      </Field>
      {type ? (
        <ul className="divide-y divide-line" data-job={type}>
          {pointsFor(content, type).map((point) => (
            <li key={point.name} className="flex gap-3 py-3 text-sm">
              {point.met ? <Check aria-hidden className="mt-0.5 size-4 shrink-0" /> : <Minus aria-hidden className="mt-0.5 size-4 shrink-0 text-muted" />}
              <div className="grid flex-1 gap-1">
                <p className="font-medium">{t(`points.${point.name}`)}</p>
                <p className="text-muted">{point.met ? t("met") : t(`reasons.${point.name}`)}</p>
              </div>
              {point.met ? null : (
                <Button size="sm" variant="ghost" aria-label={t("goTo", { name: t(`points.${point.name}`) })} onClick={() => onWrite(point.at)}>
                  {t("go")}
                </Button>
              )}
            </li>
          ))}
        </ul>
      ) : null}
    </Card>
  );
}
