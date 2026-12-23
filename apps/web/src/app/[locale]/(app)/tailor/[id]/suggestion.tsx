"use client";

import { Check, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { ActionButton, ActionForm, SubmitButton } from "@/components/action-form";
import { AreaField } from "@/components/form-field";
import { acceptSuggestion, rejectSuggestion } from "@/lib/mutations";

/** One suggested sentence beside the person's own. Accepting puts the text of the box into the copy for this job. */
export function Suggestion({ id, resumeId, version, before, after }: { id: string; resumeId: string; version: number; before: string; after: string }) {
  const t = useTranslations("editor");
  return (
    <div className="grid gap-3 rounded-control border border-line p-4">
      <details open className="text-sm">
        <summary className="min-h-9 cursor-pointer py-1 font-medium">{t("evidence")}</summary>
        <blockquote dir="auto" className="break-words border-s-2 border-line-strong ps-3">{before}</blockquote>
      </details>
      <ActionForm action={acceptSuggestion} success={t("accepted")} className="grid gap-3">
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="resume_id" value={resumeId} />
        <input type="hidden" name="version" value={version} />
        <AreaField name="after" label={t("suggestion")} defaultValue={after} rows={3} dir="auto" required />
        <div className="flex flex-wrap gap-2">
          <SubmitButton size="sm"><Check aria-hidden /> {t("accept")}</SubmitButton>
          <ActionButton type="button" action={rejectSuggestion} fields={{ id }} size="sm" variant="ghost">
            <X aria-hidden /> {t("reject")}
          </ActionButton>
        </div>
      </ActionForm>
    </div>
  );
}
