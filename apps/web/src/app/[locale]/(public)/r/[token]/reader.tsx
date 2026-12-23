"use client";

import { LockKeyholeOpen, MessageSquareText, Plus, Send } from "lucide-react";
import { Alert } from "@resana/ui/alert";
import { Button } from "@resana/ui/button";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { AreaField, SelectField, TextField } from "@/components/form-field";
import { Section } from "@/components/parts";
import type { ActionResult } from "@/lib/action-result";
import { commentChallenge, leaveComment, unlockLink } from "@/lib/mutations";
import { type Lang, solve } from "@/lib/resume";

export function Unlock({ token }: { token: string }) {
  const t = useTranslations("shared");
  return (
    <ActionForm action={unlockLink} className="grid gap-4">
      <input type="hidden" name="token" value={token} />
      <TextField name="password" type="password" label={t("password")} autoComplete="off" maxLength={100} required ltr />
      <SubmitButton className="justify-self-start"><LockKeyholeOpen aria-hidden /> {t("unlock")}</SubmitButton>
    </ActionForm>
  );
}

/** A reader's note, about one line or the whole. The owner decides what becomes of it. */
export function Comment({ token, lang, lines }: { token: string; lang: Lang; lines: { path: string; text: string }[] }) {
  const t = useTranslations("shared");
  const [sent, setSent] = useState(false);
  const [path, setPath] = useState("");
  const chosen = lines.find((line) => line.path === path);
  // the browser does some arithmetic first, which makes sending thousands of comments slow
  const send = async (form: FormData): Promise<ActionResult> => {
    const asked = await commentChallenge(form);
    if (!asked.ok) return asked;
    if (asked.data) {
      form.set("challenge", asked.data.challenge);
      form.set("nonce", String(await solve(asked.data.challenge, asked.data.difficulty)));
    }
    return leaveComment(form);
  };
  return (
    <div className="mt-8">
      <Section icon={<MessageSquareText aria-hidden />} title={t("comment")} description={t("commentBody")}>
        {sent ? (
          <Alert
            tone="success"
            title={t("commentSent")}
            action={
              <Button size="sm" variant="outline" onClick={() => setSent(false)}>
                <Plus aria-hidden /> {t("commentMore")}
              </Button>
            }
          />
        ) : (
          <ActionForm
            action={send}
            className="grid gap-4"
            onSuccess={() => {
              setSent(true);
              setPath("");
            }}
          >
            <input type="hidden" name="token" value={token} />
            <input type="hidden" name="language" value={lang} />
            <TextField name="author" label={t("author")} autoComplete="name" minLength={2} maxLength={60} required />
            <SelectField
              name="path"
              label={t("line")}
              value={path}
              onChange={(event) => setPath(event.target.value)}
              options={[{ value: "", label: t("whole") }, ...lines.map((line) => ({ value: line.path, label: line.text.length > 90 ? `${line.text.slice(0, 90)}…` : line.text }))]}
            />
            {chosen ? <AreaField key={path} name="proposal" dir="auto" label={t("proposal")} hint={t("proposalHint")} rows={3} maxLength={1000} placeholder={chosen.text} /> : null}
            <AreaField name="text" dir="auto" label={t("note")} rows={3} maxLength={1000} required={!chosen} />
            <SubmitButton className="justify-self-start"><Send aria-hidden className="rtl:-scale-x-100" /> {t("sendComment")}</SubmitButton>
          </ActionForm>
        )}
      </Section>
    </div>
  );
}
