"use client";

import { PenLine } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { AreaField, SelectField, TextField } from "@/components/form-field";
import { ResumeField } from "@/components/resume-field";
import { writeLetter } from "@/lib/mutations";
import type { Choice, Choices } from "@/lib/resumes";

/** A letter for a job that was matched before, or for a job pasted here. */
export function LetterForm({ matched, masters, chosen }: { matched: Choice[]; masters: Choices; chosen?: string }) {
  const t = useTranslations("letters");
  const job = useTranslations("tailoring");
  const editor = useTranslations("editor");
  const [value, setValue] = useState(() => matched.find((item) => item.value === chosen)?.value ?? matched[0]?.value ?? `resume:${masters.options[0]?.value}`);
  return (
    <ActionForm action={writeLetter} className="grid gap-4">
      <ResumeField
        name="about"
        label={t("about")}
        kind="master"
        defaultValue={value}
        first={matched}
        resumes={masters}
        as={(resume) => ({ value: `resume:${resume.value}`, label: t("forResume", { title: resume.label }) })}
        onValueChange={setValue}
      />
      {value.startsWith("resume:") ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField name="job_title" field="title" label={job("jobTitle")} maxLength={255} />
            <TextField name="company" label={job("company")} maxLength={255} />
          </div>
          <AreaField name="job_text" field="text" label={job("jobText")} hint={job("jobTextHint")} rows={7} minLength={30} maxLength={15000} dir="auto" required />
        </>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-3">
        <SelectField
          name="language"
          label={editor("language")}
          defaultValue={useLocale()}
          options={[
            { value: "fa", label: editor("fa") },
            { value: "en", label: editor("en") },
          ]}
        />
        <SelectField
          name="tone"
          label={t("tone")}
          options={[
            { value: "formal", label: t("tones.formal") },
            { value: "friendly", label: t("tones.friendly") },
          ]}
        />
        <SelectField
          name="length"
          label={t("length")}
          defaultValue="standard"
          options={[
            { value: "short", label: t("lengths.short") },
            { value: "standard", label: t("lengths.standard") },
          ]}
        />
      </div>
      <SubmitButton className="justify-self-start"><PenLine aria-hidden /> {t("write")}</SubmitButton>
    </ActionForm>
  );
}
