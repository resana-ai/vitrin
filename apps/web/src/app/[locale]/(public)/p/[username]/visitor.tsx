"use client";

import { Flag, Send } from "lucide-react";
import { Alert } from "@resana/ui/alert";
import { Button } from "@resana/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@resana/ui/dialog";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { AreaField, SelectField, TextField } from "@/components/form-field";
import type { ActionResult } from "@/lib/action-result";
import { contactChallenge, contactOwner, reportPage } from "@/lib/mutations";
import { solve } from "@/lib/resume";

/** Says that the page was opened, once in each browser session. */
export function Visit({ username }: { username: string }) {
  useEffect(() => {
    const key = `visit:${username}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    void fetch(`/api/visits/${username}`, { method: "POST", keepalive: true }).catch(() => undefined);
  }, [username]);
  return null;
}

/** A message to the owner. The browser does some arithmetic first, which makes sending thousands of them slow. */
export function Contact({ username }: { username: string }) {
  const t = useTranslations("public");
  const [sent, setSent] = useState(false);
  const send = async (form: FormData): Promise<ActionResult> => {
    const asked = await contactChallenge(form);
    if (!asked.ok) return asked;
    if (asked.data) {
      form.set("challenge", asked.data.challenge);
      form.set("nonce", String(await solve(asked.data.challenge, asked.data.difficulty)));
    }
    return contactOwner(form);
  };
  if (sent) return <Alert tone="success" title={t("sent")} />;
  return (
    <ActionForm action={send} onSuccess={() => setSent(true)} className="grid gap-4">
      <input type="hidden" name="username" value={username} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="sender_name" label={t("name")} autoComplete="name" minLength={2} maxLength={100} required />
        <TextField name="sender_contact" label={t("reach")} minLength={5} maxLength={100} required />
      </div>
      <AreaField name="message" label={t("message")} rows={4} minLength={5} maxLength={2000} required />
      <p className="text-sm text-muted">{t("contactHint")}</p>
      <SubmitButton className="justify-self-start"><Send aria-hidden className="rtl:-scale-x-100" /> {t("send")}</SubmitButton>
    </ActionForm>
  );
}

const REASONS = ["impersonation", "false_information", "abuse", "privacy", "other"] as const;

export function ReportPage({ username }: { username: string }) {
  const t = useTranslations("public");
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm">
          <Flag aria-hidden /> {t("report")}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("report")}</DialogTitle>
          <DialogDescription>{t("reportBody")}</DialogDescription>
        </DialogHeader>
        <ActionForm action={reportPage} success={t("reported")} onSuccess={() => setOpen(false)} className="grid gap-4">
          <input type="hidden" name="username" value={username} />
          <SelectField name="reason" label={t("reason")} options={REASONS.map((value) => ({ value, label: t(`reasons.${value}`) }))} />
          <AreaField name="details" label={t("details")} rows={3} maxLength={2000} />
          <SubmitButton className="justify-self-start"><Flag aria-hidden /> {t("sendReport")}</SubmitButton>
        </ActionForm>
      </DialogContent>
    </Dialog>
  );
}
