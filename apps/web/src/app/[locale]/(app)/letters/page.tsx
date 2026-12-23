import { PenLine, Plus } from "lucide-react";
import { Alert } from "@resana/ui/alert";
import { Button } from "@resana/ui/button";
import { Card } from "@resana/ui/card";
import { HistoryFinder } from "@/components/history-finder";
import { PageHeader } from "@resana/ui/page-header";
import { SectionTitle } from "@resana/ui/section-title";
import { getLocale, getTranslations } from "next-intl/server";
import { AppLink } from "@/components/app-link";
import { historyWindow } from "@/lib/history-window";
import { Pager, param } from "@/components/pager";
import { Section } from "@/components/parts";
import { Working } from "@/components/working";
import { ProductFigure } from "@/components/product-figure";
import { call } from "@/lib/api/raw";
import { unwrap } from "@/lib/api/server";
import { formatter } from "@/lib/format";
import { resumeChoices } from "@/lib/resumes";
import { pageLocale, type PageProps, titled } from "@/lib/page";
import type { Letter, Tailoring } from "@/lib/types";
import { LetterForm } from "./letter-form";

export const generateMetadata = titled("letters");

export default async function LettersPage({ params, searchParams }: PageProps) {
  await pageLocale(params);
  const t = await getTranslations("letters");
  const editor = await getTranslations("editor");
  const f = formatter(await getLocale());
  const sp = await searchParams;
  const page = historyWindow(param(sp, "cursor"));
  const chosen = param(sp, "tailoring");
  const [batch, jobs, masters] = await Promise.all([
    call<Letter[]>("GET", "/v1/cover-letters", { query: page.query }).then(unwrap),
    call<Tailoring[]>("GET", "/v1/tailorings").then(unwrap),
    resumeChoices({ kind: "master" }),
  ]);
  const { items: letters, next } = page.read(batch);
  const matched = jobs.map((job) => ({ value: `tailoring:${job.tailoring_id}`, label: t("forJob", { job: f.list([job.job_title, job.company]) || t("untitled") }) }));
  return (
    <>
      <div className="workspace-intro section-intro">
        <PageHeader title={t("title")} description={t("description")} />
        <ProductFigure panel scene="letters" />
      </div>
      <Working kinds={["letter"]} />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <Section icon={<PenLine aria-hidden />} title={t("new")}>
          {matched.length || masters.options.length ? (
            <LetterForm matched={matched} masters={masters} chosen={chosen ? `tailoring:${chosen}` : undefined} />
          ) : (
            <Alert
              title={t("noResume")}
              action={
                <Button asChild size="sm">
                  <AppLink href="/resumes/new"><Plus aria-hidden /> {t("makeResume")}</AppLink>
                </Button>
              }
            />
          )}
        </Section>
        <Card>
          <HistoryFinder kind="letters" fa={f.locale === "fa"} />
          <SectionTitle className="border-b border-line p-5 font-semibold sm:px-6">{t("mine")}</SectionTitle>
          {letters.length ? (
            <ul className="divide-y divide-line">
              {letters.map((letter) => (
                <li key={letter.id} id={`record-${letter.id}`} className="scroll-mt-24 target:ring-2 target:ring-inset target:ring-current ">
                  <AppLink href={`/letters/${letter.id}`} className="block px-5 py-4 hover:bg-surface-2 sm:px-6">
                    <span className="block font-medium">
                      <bdi>{f.list([letter.job_title, letter.company]) || t("untitled")}</bdi>
                    </span>
                    <span className="text-sm text-muted">
                      {editor(letter.language)} · {t(`tones.${letter.tone}`)} · {f.date(letter.created_at)}
                    </span>
                  </AppLink>
                </li>
              ))}
            </ul>
          ) : (
            <p className="p-5 text-sm text-muted sm:px-6">{t("none")}</p>
          )}
          <Pager path="/letters" params={sp} next={next} />
        </Card>
      </div>
    </>
  );
}
