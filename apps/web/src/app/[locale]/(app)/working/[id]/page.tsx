import { Check, FilePlus2, ListOrdered, PenLine, RotateCcw, Sparkles, Trash2, X } from "lucide-react";
import { Alert } from "@resana/ui/alert";
import { Button } from "@resana/ui/button";
import { PageHeader } from "@resana/ui/page-header";
import { Progress } from "@resana/ui/progress";
import { getLocale, getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { getPathname } from "@/i18n/navigation";
import { ActionButton, ActionForm, SubmitButton } from "@/components/action-form";
import { AppLink } from "@/components/app-link";
import { AreaField, TextField } from "@/components/form-field";
import { Refresh } from "@/components/live";
import { Disclosure, Section } from "@/components/parts";
import { ResumeView } from "@/components/resume-view";
import { Status } from "@/components/status";
import { call } from "@/lib/api/raw";
import { unwrap } from "@/lib/api/server";
import { formatter } from "@/lib/format";
import { cancelTask, forgetTask, keepStory, startAgain, writeByHand } from "@/lib/mutations";
import { pageLocale, recordId, type RecordProps, rightNow, titled } from "@/lib/page";
import type { Task } from "@/lib/types";

export const generateMetadata = titled("working");

const SLOW = 60_000;

/** What the assistant is doing, how far it is, and the way on when it cannot. */
export default async function WorkingPage({ params }: RecordProps) {
  await pageLocale(params);
  const id = await recordId(params);
  const t = await getTranslations("working");
  const letters = await getTranslations("letters");
  const drafts = await getTranslations("newResume");
  const codes = await getTranslations("errors.codes");
  const common = await getTranslations("common");
  const locale = await getLocale();
  const f = formatter(locale);
  const task = unwrap(await call<Task>("GET", `/v1/ai/tasks/${id}`));
  const made = task.result;
  if (made?.tailoring_id) redirect(getPathname({ href: `/tailor/${made.tailoring_id}` as "/", locale }));
  if (made?.letter_id) redirect(getPathname({ href: `/letters/${made.letter_id}` as "/", locale }));
  const given = task.input?.user_story ?? task.input?.job_text ?? task.input?.job?.text;
  const going = task.status === "queued" || task.status === "running";
  const slow = going && rightNow() - new Date(task.created_at).getTime() > SLOW;
  const reason = task.error && codes.has(task.error) ? codes(task.error, { limit: 0, words: "" }) : t("failed");
  const forget = (
    <ActionButton action={forgetTask} fields={{ id }} variant="ghost" confirm={{ title: t("forget"), description: t("forgetBody"), label: common("delete"), tone: "danger" }}>
      <Trash2 aria-hidden /> {common("delete")}
    </ActionButton>
  );
  return (
    <div className="mx-auto max-w-3xl" data-task={task.status}>
      <PageHeader title={t(`kinds.${task.kind}`)} description={f.dateTime(task.created_at)} meta={<Status value={task.status} />} actions={going ? null : forget} />
      {going ? (
        <Section icon={<Sparkles aria-hidden />} title={task.step && t.has(`steps.${task.step}`) ? t(`steps.${task.step}`) : t("queued")} description={t("leave")}>
          <Refresh seconds={2} />
          {task.total ? <Progress value={(100 * task.done) / task.total} aria-label={t("title")} valueText={t("count", { done: task.done, total: task.total })} /> : null}
          {slow ? <Alert title={t("slow")}>{t("slowBody")}</Alert> : null}
          <ActionButton action={cancelTask} fields={{ id }} variant="outline" className="justify-self-start">
            <X aria-hidden /> {t("cancel")}
          </ActionButton>
        </Section>
      ) : made?.content ? (
        <Section icon={<FilePlus2 aria-hidden />} title={drafts("draftTitle")} description={t("draftBody")}>
          {made.removed?.length ? (
            <Alert tone="warning" title={drafts("removed")}>
              <bdi>{made.removed.join(locale === "fa" ? "، " : ", ")}</bdi>
            </Alert>
          ) : null}
          <ResumeView content={made.content} lang={task.input?.language ?? "fa"} />
          <ActionForm action={keepStory} className="grid gap-4 border-t border-line pt-5">
            <input type="hidden" name="id" value={id} />
            <input type="hidden" name="created_at" value={task.created_at} />
            <TextField name="title" label={drafts("name")} defaultValue={drafts("draftName")} maxLength={255} required />
            <SubmitButton className="justify-self-start"><Check aria-hidden /> {drafts("keep")}</SubmitButton>
          </ActionForm>
        </Section>
      ) : (
        <div className="grid gap-5">
          <Alert tone={task.status === "failed" ? "danger" : undefined} title={task.status === "failed" ? reason : t("cancelled")}>
            {t("kept")}
          </Alert>
          <div className="flex flex-wrap gap-2">
            <ActionButton action={startAgain} fields={{ id }}>
              <RotateCcw aria-hidden /> {t("again")}
            </ActionButton>
            {task.kind === "tailor" && task.input?.mode === "balanced" ? (
              <ActionButton action={startAgain} fields={{ id, without_model: "1" }} variant="outline">
                <ListOrdered aria-hidden /> {t("byRules")}
              </ActionButton>
            ) : null}
            {task.kind === "story" ? (
              <Button asChild variant="outline">
                <AppLink href="/resumes/new"><PenLine aria-hidden /> {t("byHand")}</AppLink>
              </Button>
            ) : null}
          </div>
          {task.kind === "letter" ? (
            <Section icon={<PenLine aria-hidden />} title={t("byHand")}>
              <ActionForm action={writeByHand} className="grid gap-4">
                <input type="hidden" name="id" value={id} />
                <input type="hidden" name="created_at" value={task.created_at} />
                <AreaField name="text" label={letters("text")} rows={10} maxLength={10000} dir="auto" required />
                <SubmitButton className="justify-self-start"><Check aria-hidden /> {letters("save")}</SubmitButton>
              </ActionForm>
            </Section>
          ) : null}
          {given ? (
            <Disclosure title={t("given")}>
              <p dir="auto" className="whitespace-pre-wrap text-sm [overflow-wrap:anywhere]">{given}</p>
            </Disclosure>
          ) : null}
        </div>
      )}
    </div>
  );
}
