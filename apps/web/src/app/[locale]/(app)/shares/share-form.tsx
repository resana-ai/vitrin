"use client";

import { Eye, Link2, Save } from "lucide-react";
import { Button } from "@resana/ui/button";
import { CopyButton } from "@resana/ui/copy-button";
import { SwitchField } from "@resana/ui/switch";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { AppLink } from "@/components/app-link";
import { PagesView } from "@/components/pages-view";
import { hasPages, type Pages } from "@/lib/design";
import { SelectField, TextField } from "@/components/form-field";
import { ResumeField } from "@/components/resume-field";
import { changeLink, shareResume } from "@/lib/mutations";
import type { Choices } from "@/lib/resumes";
import type { ShareLink } from "@/lib/types";

const FLAGS = ["allow_download", "show_contacts", "allow_comments", "card"] as const;
type Flags = Record<(typeof FLAGS)[number], boolean>;

/** What readers of a link may see and do. */
function Switches({ start, onContacts }: { start: Flags; onContacts?: (value: boolean) => void }) {
  const t = useTranslations("shares");
  const [on, setOn] = useState(start);
  return FLAGS.map((name) => (
    <div key={name}>
      <SwitchField label={t(`flags.${name}`)} description={t(`flagHints.${name}`)} checked={on[name]} onCheckedChange={(value) => {
        setOn({ ...on, [name]: value });
        if (name === "show_contacts") onContacts?.(value);
      }} />
      <input type="hidden" name={name} value={on[name] ? "on" : ""} />
    </div>
  ));
}

function RecipientPreview({ id, contacts }: { id: string; contacts: boolean }) {
  const t = useTranslations("shares");
  const lang = useLocale() === "en" ? "en" : "fa";
  const [shown, setShown] = useState<(Pages & { version_no: number }) | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  async function preview() {
    setShown(null);
    setBusy(true);
    setFailed(false);
    try {
      const res = await fetch(`/api/preview/${id}?lang=${lang}&audience=recipient&show_contacts=${contacts}`, { cache: "no-store" });
      const data = await res.json();
      const versionNo = data?.version_no;
      if (!res.ok || data?.audience !== "recipient" || data.show_contacts !== contacts ||
          !Number.isSafeInteger(versionNo) || versionNo < 1 || !hasPages(data))
        throw new Error("Recipient preview unavailable");
      setShown({ ...data, version_no: versionNo });
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="grid gap-3 rounded-control border border-line p-4" data-recipient-preview>
      <Button type="button" className="justify-self-start" disabled={busy || !id} onClick={preview}>
        <Eye aria-hidden /> {busy ? t("rendering") : t("asVisitor")}
      </Button>
      <p className="text-sm text-muted">{t("visitorHint")}</p>
      {failed && <p role="alert">{t("visitorError")}</p>}
      {shown && <>
        <p role="status" className="text-sm font-medium">{t("visitorVersion", { n: shown.version_no })}</p>
        <PagesView pages={shown} lang={lang} />
        <AppLink href={`/resumes/${id}`} className="text-sm underline underline-offset-4">{t("editVisibility")}</AppLink>
      </>}
    </section>
  );
}

/** A secret address is shown once, right after it is made: Vitrin keeps only a fingerprint of it. */
export function ShareForm({ resumes, chosen, closed = [] }: { resumes: Choices; chosen?: string; closed?: string[] }) {
  const t = useTranslations("shares");
  const [made, setMade] = useState<{ id: string; url: string; qr: string; slug: boolean } | null>(null);
  if (made && closed.includes(made.id)) setMade(null);
  const [slug, setSlug] = useState("");
  const [resume, setResume] = useState(resumes.options.find((item) => item.value === chosen)?.value ?? resumes.options[0]?.value ?? "");
  const [contacts, setContacts] = useState(false);
  return (
    <div className="grid gap-5">
      <ActionForm
        action={shareResume}
        className="grid gap-4"
        onSuccess={(result) => {
          if (result.data?.url) setMade({ id: result.data.id, url: result.data.url, qr: result.data.qr, slug: !!slug });
        }}
      >
        <ResumeField name="resume_id" label={t("resume")} defaultValue={chosen} resumes={resumes} onValueChange={setResume} />
        <TextField name="purpose" label={t("purpose")} hint={t("purposeHint")} maxLength={100} />
        <SelectField name="days" field="expires_in_days" label={t("days")} defaultValue="7" options={(["1", "7", "30"] as const).map((value) => ({ value, label: t(`lasts.${value}`) }))} />
        <SelectField
          name="mode"
          label={t("shows")}
          options={[
            { value: "latest", label: t("latest") },
            { value: "fixed_version", label: t("fixed") },
          ]}
        />
        <TextField name="slug" label={t("slug")} hint={t("slugHint")} ltr minLength={4} maxLength={40} value={slug} onChange={(event) => setSlug(event.target.value)} />
        <TextField name="password" type="password" label={t("password")} hint={t("passwordHint")} ltr autoComplete="new-password" minLength={6} maxLength={100} required={!!slug} />
        <Switches start={{ allow_download: false, show_contacts: false, allow_comments: false, card: false }} onContacts={setContacts} />
        <RecipientPreview key={resume + String(contacts)} id={resume} contacts={contacts} />
        <SubmitButton className="justify-self-start"><Link2 aria-hidden /> {t("make")}</SubmitButton>
      </ActionForm>
      {made ? (
        <div role="status" className="grid gap-3 rounded-control border border-line-strong p-4">
          <p className="text-sm font-medium">{t("ready")}</p>
          <p dir="ltr" className="text-sm [overflow-wrap:anywhere]" data-share-url>
            {made.url}
          </p>
          {made.slug ? null : <p className="text-sm text-muted">{t("once")}</p>}
          <CopyButton text={made.url} label={t("copy")} />
          {/* eslint-disable-next-line @next/next/no-img-element -- made with the link and kept nowhere */}
          <img src={made.qr} alt={t("qr")} width={160} height={160} className="rounded-control bg-white p-2" data-share-qr />
          <a href={made.qr} download="link-qr.svg" className="text-sm underline underline-offset-4">
            {t("saveQr")}
          </a>
        </div>
      ) : null}
    </div>
  );
}

export function LinkSettings({ link }: { link: ShareLink }) {
  const t = useTranslations("shares");
  return (
    <ActionForm action={changeLink} success={t("changed")} className="grid gap-4">
      <input type="hidden" name="id" value={link.id} />
      <Switches start={link} />
      <TextField name="password" type="password" label={link.locked ? t("newPassword") : t("password")} hint={link.locked ? t("newPasswordHint") : undefined} ltr autoComplete="new-password" minLength={6} maxLength={100} />
      <SubmitButton size="sm" className="justify-self-start">
        <Save aria-hidden /> {t("save")}
      </SubmitButton>
    </ActionForm>
  );
}
