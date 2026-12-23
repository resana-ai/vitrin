"use client";

import { Globe, Save } from "lucide-react";
import { ConfirmDialog } from "@resana/ui/dialog";
import { Button } from "@resana/ui/button";
import { CheckboxField } from "@resana/ui/checkbox";
import { SwitchField } from "@resana/ui/switch";
import { toast } from "@resana/ui/toast";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { AppLink } from "@/components/app-link";
import { SelectField, TextField } from "@/components/form-field";
import { ResumeField } from "@/components/resume-field";
import { publishPage, savePage } from "@/lib/mutations";
import type { Choices } from "@/lib/resumes";
import type { Page } from "@/lib/types";

export function PageForm({ page, resumes }: { page: Page; resumes: Choices }) {
  const t = useTranslations("page");
  const common = useTranslations("common");
  const [contact, setContact] = useState(page.contact_enabled);
  return (
    <ActionForm action={savePage} success={common("saved")} className="grid gap-4">
      <TextField name="username" label={t("username")} hint={t("usernameHint")} defaultValue={page.username} ltr minLength={3} maxLength={30} pattern="[A-Za-z0-9][A-Za-z0-9\-]*" autoComplete="off" required />
      <ResumeField name="resume_id" label={t("resume")} defaultValue={page.resume_id ?? resumes.options[0]?.value} first={[{ value: "", label: t("noneChosen") }]} resumes={resumes} />
      <SelectField name="theme" label={t("theme")} defaultValue={page.theme} options={(["day", "night", "dark-blue"] as const).map((value) => ({ value, label: t(`themes.${value}`) }))} />
      <SwitchField label={t("contact")} description={t("contactHint")} checked={contact} onCheckedChange={setContact} />
      <input type="hidden" name="contact_enabled" value={contact ? "on" : ""} />
      <SubmitButton className="justify-self-start"><Save aria-hidden /> {common("save")}</SubmitButton>
    </ActionForm>
  );
}

/** Publishing makes personal information public, so what will be seen is said once more before it happens. */
export function PublishForm({ live, page }: { live: boolean; page: Page }) {
  const t = useTranslations("page");
  const common = useTranslations("common");
  const [visibility, setVisibility] = useState(page.status === "published" ? "public" : "unlisted");
  const [indexable, setIndexable] = useState(!!page.indexable);
  const [open, setOpen] = useState(false);
  const [issue, setIssue] = useState("");
  const [pending, start] = useTransition();
  const run = () =>
    new Promise<void>((resolve) => {
      start(async () => {
        setIssue("");
        const form = new FormData();
        form.set("visibility", visibility);
        if (indexable) form.set("indexable", "on");
        const result = await publishPage(form);
        if (result.ok) {
          setOpen(false);
          toast({ title: t("done"), tone: "success" });
        } else if (result.error.code === "FACT_LOCK_FAILED") {
          setOpen(false);
          setIssue(result.error.title);
        } else toast({ title: result.error.title, description: result.error.detail ?? undefined, tone: "danger" });
        resolve();
      });
    });
  return (
    <div className="grid gap-4 border-t border-line pt-4">
      {live ? <p className="text-sm text-muted">{t("again")}</p> : null}
      <SelectField
        name="visibility"
        label={t("visibility")}
        value={visibility}
        onChange={(event) => setVisibility(event.target.value)}
        options={[
          { value: "unlisted", label: t("unlisted") },
          { value: "public", label: t("public") },
        ]}
      />
      {visibility === "public" ? <CheckboxField label={t("indexable")} checked={indexable} onCheckedChange={(value) => setIndexable(value === true)} /> : null}
      {issue && page.resume_id ? (
        <div role="alert" className="grid gap-3 rounded-control border border-line-strong bg-surface-2 p-4 text-sm">
          <p className="font-semibold">{t("checkBeforePublishing")}</p>
          <p className="break-words">{issue}</p>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="sm" variant="outline">
              <AppLink href={`/resumes/${page.resume_id}`}>{t("editResume")}</AppLink>
            </Button>
            <Button asChild size="sm" variant="ghost">
              <AppLink href="/facts">{t("checkFacts")}</AppLink>
            </Button>
          </div>
        </div>
      ) : null}
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        trigger={<Button className="justify-self-start"><Globe aria-hidden /> {live ? t("publishAgain") : t("publish")}</Button>}
        title={t("publish")}
        description={visibility === "public" ? t("confirmPublic") : t("confirmUnlisted")}
        confirmLabel={t("publish")}
        cancelLabel={common("cancel")}
        loading={pending}
        onConfirm={run}
      />
    </div>
  );
}
