import { Button } from "@resana/ui/button";
import { Card } from "@resana/ui/card";
import { SectionTitle } from "@resana/ui/section-title";
import { X } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { call } from "@/lib/api/raw";
import { formatter } from "@/lib/format";
import { putStepAway } from "@/lib/mutations";
import type { NextStep } from "@/lib/types";
import { ActionButton } from "./action-form";
import { AppLink } from "./app-link";

const PLACE: Record<NextStep["kind"], (step: NextStep) => string> = {
  comments: () => "/shares?view=comments",
  link_ends: (step) => `/shares?resume=${step.resume_id}`,
  base_changed: (step) => `/resumes/${step.resume_id}/base`,
  import_ready: (step) => `/import/${step.ref}`,
  milestone: () => "/facts",
  not_sent: (step) => `/exports?resume=${step.resume_id}`,
};

/** What the person could do next, by rules from their own records. Nothing is shown when there is nothing to do. */
export async function NextSteps({ resume }: { resume?: string }) {
  const t = await getTranslations("steps");
  const f = formatter(await getLocale());
  const { data: steps } = await call<NextStep[]>("GET", "/v1/next-steps", { query: { resume_id: resume } });
  if (!Array.isArray(steps) || !steps.length) return null;
  return (
    <Card className="mb-6" data-steps={steps.length}>
      <SectionTitle className="border-b border-line px-5 py-4 font-semibold">{t("title")}</SectionTitle>
      <ul className="divide-y divide-line">
        {steps.map((step) => {
          const values = { title: step.title, count: step.count, date: step.date ? f.date(step.date) : "" };
          return (
            <li key={step.key} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3">
              <div className="min-w-0 flex-1 basis-60 text-sm">
                <p className="font-medium [overflow-wrap:anywhere]">{t(`kinds.${step.kind}.what`, values)}</p>
                <p className="text-muted">{t(`kinds.${step.kind}.why`, values)}</p>
              </div>
              <span className="flex items-center gap-1">
                <Button asChild size="sm" variant="outline">
                  <AppLink href={PLACE[step.kind](step)}>{t(`kinds.${step.kind}.do`)}</AppLink>
                </Button>
                <ActionButton action={putStepAway} fields={{ key: step.key }} size="icon-sm" variant="ghost" aria-label={t("notUseful", { name: t(`kinds.${step.kind}.what`, values) })} title={t("notUsefulShort")}>
                  <X aria-hidden />
                </ActionButton>
              </span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
