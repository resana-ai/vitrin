"use client";

import { Button } from "@resana/ui/button";
import { SwitchField } from "@resana/ui/switch";
import { toast } from "@resana/ui/toast";
import { Eye, Pencil, Send } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { AreaField, SelectField, TextField } from "@/components/form-field";
import { ResumeField } from "@/components/resume-field";
import { draftMail, type MailReview, sendMail } from "@/lib/mutations";
import type { Choices } from "@/lib/resumes";

/** Writes the message, shows it whole as it will arrive, and sends it only after the person says so. */
export function MailForm({ resumes, chosen }: { resumes: Choices; chosen?: string }) {
  const t = useTranslations("mail");
  const editor = useTranslations("editor");
  const locale = useLocale();
  const [draft, setDraft] = useState<(MailReview & { form: FormData }) | null>(null);
  const [download, setDownload] = useState(true);
  const [round, setRound] = useState(0);
  const [pending, start] = useTransition();
  const said = (name: string) => String(draft?.form.get(name) ?? "");
  return (
    <>
      <ActionForm
        key={round}
        keep
        className={draft ? "hidden" : "grid gap-4"}
        action={async (form) => {
          const result = await draftMail(form);
          if (result.ok && result.data) {
            form.set("id", crypto.randomUUID());
            form.set("version_id", result.data.versionId);
            setDraft({ form, ...result.data });
          }
          return result;
        }}
      >
        <ResumeField name="resume_id" label={t("resume")} defaultValue={chosen} resumes={resumes} />
        <TextField name="to" type="email" ltr label={t("to")} hint={t("toHint")} maxLength={320} required />
        <TextField name="subject" label={t("subject")} maxLength={200} required />
        <AreaField name="message" dir="auto" label={t("message")} rows={6} maxLength={4000} required />
        <SelectField
          name="language"
          label={t("language")}
          defaultValue={locale === "en" ? "en" : "fa"}
          options={[
            { value: "fa", label: editor("fa") },
            { value: "en", label: editor("en") },
          ]}
        />
        <TextField name="password" type="password" label={t("password")} hint={t("passwordHint")} ltr autoComplete="new-password" minLength={6} maxLength={100} />
        <SwitchField label={t("download")} checked={download} onCheckedChange={setDownload} />
        <input type="hidden" name="allow_download" value={download ? "on" : ""} />
        <SubmitButton className="justify-self-start"><Eye aria-hidden /> {t("review")}</SubmitButton>
      </ActionForm>
      {draft ? (
        <div className="grid gap-4" data-mail-draft>
          <dl className="grid gap-3 text-sm">
            <div>
              <dt className="text-muted">{t("resume")}</dt>
              <dd className="mt-0.5 font-medium [overflow-wrap:anywhere]">
                <bdi>{draft.title}</bdi> · {t("version", { n: draft.versionNo })}
              </dd>
            </div>
            {(["to", "subject"] as const).map((name) => (
              <div key={name}>
                <dt className="text-muted">{t(name)}</dt>
                <dd dir="auto" className="mt-0.5 font-medium [overflow-wrap:anywhere]">
                  {said(name)}
                </dd>
              </div>
            ))}
          </dl>
          <div className="rounded-control border border-line bg-surface-2 p-4 text-sm [overflow-wrap:anywhere]" data-mail-body>
            {draft.body.split("\n").map((line, index) => (
              <p dir="auto" className="min-h-[1lh] whitespace-pre-wrap" key={index}>
                {line.split(/(https?:\/\/\S+|[^\s@]+@[^\s@]+)/g).map((part, partIndex) =>
                  partIndex % 2 ? <bdi key={partIndex} dir="ltr">{part}</bdi> : part,
                )}
              </p>
            ))}
          </div>
          <p className="text-sm text-muted">{t("linkMade")} {t(said("allow_download") === "on" ? "downloadOn" : "downloadOff")}</p>
          <div className="flex flex-wrap gap-2">
            <Button
              loading={pending}
              onClick={() =>
                start(async () => {
                  const result = await sendMail(draft.form);
                  if (!result.ok) return void toast({ title: result.error.title, description: result.error.detail ?? undefined, tone: "danger" });
                  toast({ title: t("sent"), tone: "success" });
                  setDraft(null);
                  setRound((n) => n + 1);
                })
              }
            >
              <Send aria-hidden className="rtl:-scale-x-100" /> {t("send")}
            </Button>
            <Button variant="ghost" disabled={pending} onClick={() => setDraft(null)}>
              <Pencil aria-hidden /> {t("edit")}
            </Button>
          </div>
        </div>
      ) : null}
    </>
  );
}
