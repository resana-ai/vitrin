"use client";

import { Button } from "@resana/ui/button";
import { CopyButton } from "@resana/ui/copy-button";
import { Field } from "@resana/ui/field";
import { Textarea } from "@resana/ui/input";
import { RefineText } from "@resana/ui/refine";
import { toast } from "@resana/ui/toast";
import { Download } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { saveLetter } from "@/lib/mutations";

/** The letter: edited and saved here, then copied or taken as a PDF. Vitrin sends it to nobody. */
export function LetterText({ id, content, language, facts }: { id: string; content: string; language: "fa" | "en"; facts: Record<string, unknown> }) {
  const t = useTranslations("letters");
  const locale = useLocale() === "en" ? "en" : "fa";
  const [text, setText] = useState(content);
  const [kept, setKept] = useState(content);
  const [pending, start] = useTransition();
  const changed = text.trim() !== kept.trim();
  const save = () =>
    start(async () => {
      const form = new FormData();
      form.set("id", id);
      form.set("content", text);
      const result = await saveLetter(form);
      if (result.ok) setKept(text);
      toast(result.ok ? { title: t("saved"), tone: "success" } : { title: result.error.title, tone: "danger" });
    });
  return (
    <div className="grid gap-4">
      <Field label={t("text")} hint={t("textHint")}>
        <Textarea lang={language} dir={language === "fa" ? "rtl" : "ltr"} rows={18} className="leading-8" value={text} onChange={(event) => setText(event.target.value)} />
      </Field>
      <RefineText
        product="vitrin"
        surface="letter"
        locale={locale}
        field="A cover letter for a job application"
        actions={["shorten", "formal", "friendly", "fix", "custom"]}
        facts={facts}
        read={() => text}
        write={setText}
      />
      <div className="flex flex-wrap items-center gap-2">
        <Button loading={pending} disabled={!changed || !text.trim()} onClick={save}>
          {t("save")}
        </Button>
        {/* the file is made from what is saved */}
        {changed ? (
          <p className="text-sm text-muted">{t("saveFirst")}</p>
        ) : (
          <Button asChild variant="outline">
            <a href={`/api/letters/${id}`} download>
              <Download aria-hidden /> {t("pdf")}
            </a>
          </Button>
        )}
        <CopyButton text={text} label={t("copy")} />
      </div>
    </div>
  );
}
