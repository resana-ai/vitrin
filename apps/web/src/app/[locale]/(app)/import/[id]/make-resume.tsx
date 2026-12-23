"use client";

import { CheckboxField } from "@resana/ui/checkbox";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { TextField } from "@/components/form-field";

/** A résumé out of the confirmed facts, if the person wants one. */
export function MakeResume({ title }: { title: string }) {
  const t = useTranslations("imports");
  const [on, setOn] = useState(true);
  return (
    <div className="grid gap-3">
      <CheckboxField label={t("makeResume")} checked={on} onCheckedChange={(value) => setOn(value === true)} />
      <input type="hidden" name="make_resume" value={on ? "on" : ""} />
      {on ? <TextField name="title" field="create_resume_title" label={t("resumeName")} defaultValue={title} maxLength={255} required className="max-w-md" /> : null}
    </div>
  );
}
