import { ArrowLeft, Trash2 } from "lucide-react";
import { Button } from "@resana/ui/button";
import { PageHeader } from "@resana/ui/page-header";
import { getLocale, getTranslations } from "next-intl/server";
import { ActionButton } from "@/components/action-form";
import { AppLink } from "@/components/app-link";
import { call } from "@/lib/api/raw";
import { unwrap } from "@/lib/api/server";
import { formatter } from "@/lib/format";
import { deleteLetter } from "@/lib/mutations";
import { pageLocale, recordId, type RecordProps, titled } from "@/lib/page";
import { groundsOf } from "@/lib/resume";
import type { Letter, ResumeDetail } from "@/lib/types";
import { LetterText } from "./letter-text";

export const generateMetadata = titled("letters");

export default async function LetterPage({ params }: RecordProps) {
  await pageLocale(params);
  const id = await recordId(params);
  const t = await getTranslations("letters");
  const common = await getTranslations("common");
  const editor = await getTranslations("editor");
  const f = formatter(await getLocale());
  const letter = unwrap(await call<Letter>("GET", `/v1/cover-letters/${id}`));
  // the letter outlives its résumé; without it the assistant works from the letter alone
  const { data: resume } = await call<ResumeDetail>("GET", `/v1/resumes/${letter.resume_id}`);
  const facts = { ...(resume ? groundsOf(resume.current_version.content, letter.language) : {}), ...(letter.job_title ? { job: letter.job_title } : {}), ...(letter.company ? { company: letter.company } : {}) };
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title={t("letter")}
        description={[editor(letter.language), t(`tones.${letter.tone}`), f.date(letter.created_at)].join(" · ")}
        actions={
          <>
            <Button asChild variant="ghost">
              <AppLink href="/letters"><ArrowLeft aria-hidden className="rtl:-scale-x-100" /> {t("title")}</AppLink>
            </Button>
            <ActionButton action={deleteLetter} fields={{ id }} variant="outline" confirm={{ title: t("remove"), description: t("removeBody"), label: common("delete"), tone: "danger" }}>
              <Trash2 aria-hidden /> {common("delete")}
            </ActionButton>
          </>
        }
      />
      {letter.evidence?.length ? (
        <details className="mb-4 rounded-control border border-line bg-surface p-4">
          <summary className="cursor-pointer text-sm font-medium">{editor("evidence")}</summary>
          <ul className="mt-2 divide-y divide-line text-sm">
            {letter.evidence.map(fact => (
              <li key={fact.id}>
                <AppLink className="inline-flex min-h-11 items-center break-words underline underline-offset-4"
                  href={`/facts?view=confirmed&cursor=${Math.floor(fact.position / 100) * 100}#record-${fact.id}`}
                  target="_blank" rel="noopener noreferrer">
                  <bdi>{fact.label}</bdi><span className="sr-only">{editor("openEvidence")}</span>
                </AppLink>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
      <LetterText id={id} content={letter.content} language={letter.language} facts={facts} />
    </div>
  );
}
