"use client";

import { Check, ClipboardPaste, FileArchive, FileJson, FileText, FolderGit2, PenLine, RotateCcw, ScanText } from "lucide-react";
import { Alert } from "@resana/ui/alert";
import { Button } from "@resana/ui/button";
import { Field } from "@resana/ui/field";
import { FileDrop } from "@resana/ui/file-drop";
import { Input, Textarea } from "@resana/ui/input";
import { Segmented } from "@resana/ui/segmented";
import { toast } from "@resana/ui/toast";
import { useLocale, useTranslations } from "next-intl";
import { type ReactNode, useEffect, useRef, useState, useTransition } from "react";
import { AppLink } from "@/components/app-link";
import { ResumeView } from "@/components/resume-view";
import { useRouter } from "@/i18n/navigation";
import { saveDraft } from "@/lib/mutations";
import type { Content } from "@/lib/resume";

const FILES = {
  cv_file: { accept: ".pdf,.docx,.jpg,.jpeg,.png", max: 10 * 1024 * 1024 },
  linkedin_export: { accept: ".zip", max: 50 * 1024 * 1024 },
  resume_file: { accept: ".json", max: 1024 * 1024 },
} as const;
const KINDS = ["cv_file", "linkedin_export", "text", "github", "resume_file"] as const;
type Kind = (typeof KINDS)[number];

interface Read {
  format: "json_resume" | "vitrin";
  title: string;
  content: Content;
  left_out: string[];
}

function isPreview(value: Partial<Read> | undefined): value is Read {
  return !!value &&
    (value.format === "vitrin" || value.format === "json_resume") &&
    typeof value.title === "string" &&
    !!value.content && typeof value.content === "object" && !Array.isArray(value.content) &&
    Array.isArray(value.left_out) && value.left_out.every((item) => typeof item === "string");
}

/** A file made for exchange holds a whole résumé: the person looks at it and keeps it or not. */
function Keep({ read, onLeave }: { read: Read; onLeave: () => void }) {
  const t = useTranslations("imports");
  const locale = useLocale();
  const [title, setTitle] = useState(read.title || t("defaultTitle"));
  const [pending, start] = useTransition();
  return (
    <div className="grid gap-4" data-read={read.format}>
      <h3 className="font-semibold">{t(`formats.${read.format}`)}</h3>
      {read.left_out.length ? (
        <Alert tone="warning" title={t("leftOut")}>
          <bdi dir="ltr">{read.left_out.join(", ")}</bdi>
        </Alert>
      ) : null}
      <ResumeView content={read.content} lang={locale === "en" ? "en" : "fa"} />
      <Field label={t("resumeName")}>
        <Input dir="auto" maxLength={255} value={title} onChange={(event) => setTitle(event.target.value)} />
      </Field>
      <div className="flex flex-wrap gap-2">
        <Button
          loading={pending}
          disabled={!title.trim()}
          onClick={() =>
            start(async () => {
              const result = await saveDraft(title.trim(), read.content);
              if (result && !result.ok) toast({ title: result.error.title, tone: "danger" });
            })
          }
        >
          <Check aria-hidden /> {t("keepResume")}
        </Button>
        <Button variant="ghost" disabled={pending} onClick={onLeave}>
          <RotateCcw aria-hidden /> {t("another")}
        </Button>
      </div>
    </div>
  );
}

const ICONS: Record<Kind, ReactNode> = {
  cv_file: <FileText aria-hidden />,
  linkedin_export: <FileArchive aria-hidden />,
  resume_file: <FileJson aria-hidden />,
  text: <ClipboardPaste aria-hidden />,
  github: <FolderGit2 aria-hidden />,
};

/** One way in at a time: a file, LinkedIn's own export, pasted text or a public GitHub account. `logos` come from the server. */
export function Upload({ logos = {} }: { logos?: Partial<Record<Kind, ReactNode>> }) {
  const t = useTranslations("imports");
  const codes = useTranslations("errors.codes");
  const router = useRouter();
  const [kind, setKind] = useState<Kind>("cv_file");
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState("");
  const [account, setAccount] = useState("");
  const [read, setRead] = useState<Read | null>(null);
  const [problem, setProblem] = useState("");
  const [pending, start] = useTransition();
  const scan = useRef<AbortController | null>(null);
  const invalidate = () => {
    scan.current?.abort();
    setProblem("");
  };
  useEffect(() => () => scan.current?.abort(), []);
  const ready = kind === "text" ? text.trim().length >= 20 : kind === "github" ? !!account.trim() : !!file;
  const send = () =>
    start(async () => {
      invalidate();
      const controller = new AbortController();
      scan.current = controller;
      const form = new FormData();
      form.set("kind", kind);
      if (kind === "text") form.set("text", text);
      else if (kind === "github") form.set("text", account.trim());
      else if (file) form.set("file", file);
      const response = await fetch("/api/imports", { method: "POST", body: form, signal: controller.signal }).catch(() => undefined);
      const answer = (await response?.json().catch(() => undefined)) as ({ id?: string; code?: string } & Partial<Read>) | undefined;
      if (controller.signal.aborted) return;
      if (response?.ok && kind === "resume_file" && isPreview(answer)) return setRead(answer);
      if (response?.ok && kind !== "resume_file" && typeof answer?.id === "string" && answer.id) {
        return router.push(`/import/${encodeURIComponent(answer.id)}` as never);
      }
      setProblem(answer?.code && codes.has(answer.code) ? codes(answer.code, { limit: 0, words: "" }) : t("failed"));
    });
  if (read)
    return (
      <Keep
        read={read}
        onLeave={() => {
          setRead(null);
          setFile(null);
        }}
      />
    );
  return (
    <div className="grid gap-4">
      <Segmented
        label={t("newTitle")}
        className="flex-wrap justify-self-start"
        value={kind}
        onValueChange={(value) => {
          invalidate();
          setKind(value as Kind);
          setFile(null);
        }}
        options={KINDS.map((value) => ({ value, label: t(`kinds.${value}`), icon: logos[value] ?? ICONS[value] }))}
      />
      {kind === "text" ? (
        <Field label={t("text")} hint={t("textHint")}>
          <Textarea dir="auto" rows={9} maxLength={20000} value={text} onChange={(event) => { invalidate(); setText(event.target.value); }} />
        </Field>
      ) : kind === "github" ? (
        <Field label={t("github")} hint={t("githubHint")}>
          <Input ltr maxLength={100} value={account} onChange={(event) => { invalidate(); setAccount(event.target.value); }} />
        </Field>
      ) : (
        <FileDrop
          key={kind}
          accept={FILES[kind].accept}
          maxBytes={FILES[kind].max}
          value={file}
          onChange={(next: File | null) => {
            invalidate();
            setFile(next);
          }}
          onReject={() => setProblem(t(`reject.${kind}`))}
          label={t(`drop.${kind}`)}
          hint={t(`hint.${kind}`)}
        />
      )}
      {problem ? (
        <Alert
          tone="danger"
          title={problem}
          action={
            kind === "text" ? (
              <Button asChild size="sm" variant="outline">
                <AppLink href="/resumes/new"><PenLine aria-hidden /> {t("byHand")}</AppLink>
              </Button>
            ) : undefined
          }
        >
          {kind === "text" ? t("textStays") : null}
        </Alert>
      ) : null}
      <Button className="justify-self-start" disabled={!ready} loading={pending} onClick={send}>
        {pending ? null : <ScanText aria-hidden />} {pending ? t("reading") : t("read")}
      </Button>
      <p className="text-sm text-muted">{t("later")}</p>
    </div>
  );
}
