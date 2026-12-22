import { Alert } from "@resana/ui/alert";
import { Badge } from "@resana/ui/badge";
import { Button } from "@resana/ui/button";
import { Card } from "@resana/ui/card";
import { HistoryFinder } from "@/components/history-finder";
import { PageHeader } from "@resana/ui/page-header";
import { SectionTitle } from "@resana/ui/section-title";
import { ArrowUpRight, Download, FileDown, Plus, RotateCcw } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { ActionButton, ActionForm, SubmitButton } from "@/components/action-form";
import { AppLink } from "@/components/app-link";
import { SelectField } from "@/components/form-field";
import { historyWindow } from "@/lib/history-window";
import { Pager, param } from "@/components/pager";
import { Section } from "@/components/parts";
import { ProductFigure } from "@/components/product-figure";
import { call } from "@/lib/api/raw";
import { unwrap } from "@/lib/api/server";
import { formatter } from "@/lib/format";
import { handOver, makeExport } from "@/lib/mutations";
import { ResumeField } from "@/components/resume-field";
import { resumeChoices, resumeTitles } from "@/lib/resumes";
import { pageLocale, type PageProps, titled } from "@/lib/page";
import { getPartners } from "@/lib/partners";
import { type Export, EXPORT_FORMATS } from "@/lib/types";

export const generateMetadata = titled("exports");

export default async function ExportsPage({ params, searchParams }: PageProps) {
  await pageLocale(params);
  const t = await getTranslations("exports");
  const editor = await getTranslations("editor");
  const f = formatter(await getLocale());
  const sp = await searchParams;
  const page = historyWindow(param(sp, "cursor"));
  const chosen = param(sp, "resume");
  const [resumes, batch, partners] = await Promise.all([
    resumeChoices({ chosen }),
    call<Export[]>("GET", "/v1/exports", { query: page.query }).then(unwrap),
    getPartners(),
  ]);
  const { items: files, next } = page.read(batch);
  const names = await resumeTitles(files.map((file) => file.resume_id));
  return (
    <>
      <div className="workspace-intro section-intro">
        <PageHeader title={t("title")} description={t("description")} />
        <ProductFigure panel scene="share" />
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-[22rem_minmax(0,1fr)]">
        <Section icon={<FileDown aria-hidden />} title={t("new")}>
          {resumes.options.length ? (
            <ActionForm action={makeExport} success={t("made")} className="grid gap-4">
              <ResumeField name="resume_id" label={t("resume")} defaultValue={chosen} resumes={resumes} />
              <SelectField name="format" label={t("format")} options={EXPORT_FORMATS.map((value) => ({ value, label: t(`formats.${value}`) }))} />
              <p data-tex-hint className="hidden text-xs leading-relaxed text-muted">{t("compile")}</p>
              <SelectField
                name="language"
                label={editor("language")}
                defaultValue={f.locale}
                options={[
                  { value: "fa", label: editor("fa") },
                  { value: "en", label: editor("en") },
                ]}
              />
              <SubmitButton className="justify-self-start"><FileDown aria-hidden /> {t("make")}</SubmitButton>
            </ActionForm>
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
          <HistoryFinder kind="exports" fa={f.locale === "fa"} />
          <SectionTitle className="border-b border-line p-5 font-semibold sm:px-6">{t("mine")}</SectionTitle>
          {files.length ? (
            <ul className="divide-y divide-line">
              {files.map((file) => (
                <li key={file.id} id={`record-${file.id}`} className="scroll-mt-24 target:ring-2 target:ring-inset target:ring-current flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4 sm:px-6">
                  <div className="min-w-0 flex-1 basis-48">
                    <p className="font-medium">
                      <bdi>{names.get(file.resume_id) ?? t("deletedResume")}</bdi>
                    </p>
                    <p className="text-sm text-muted">
                      {file.version_no != null && (
                        <>
                          {file.version_id && names.has(file.resume_id) ? (
                            <AppLink prefetch={false} className="underline underline-offset-4 hover:text-fg" href={`/resumes/${file.resume_id}/versions?version=${file.version_id}&lang=${file.language}`}>
                              {t("revision", { n: file.version_no })}
                            </AppLink>
                          ) : t("revision", { n: file.version_no })} ·{" "}
                        </>
                      )}
                      {editor(file.language)} · {f.dateTime(file.created_at)}
                    </p>
                    {file.status === "failed" && file.version_id && ["pdf", "png", "zip"].includes(file.format) ? (
                      <p className="mt-1.5 text-xs leading-relaxed text-muted">{t("retryHint")}</p>
                    ) : null}
                  </div>
                  {/* below this share, a machine that reads the file misses some of its words */}
                  {file.round_trip_score !== null && file.round_trip_score < 0.9 ? <Badge tone="warning">{t("readable", { n: f.number(Math.round(file.round_trip_score * 100)) })}</Badge> : null}
                  <Badge>{t(`formats.${file.format}`)}</Badge>
                  {file.status === "completed" ? <Button asChild variant="outline" size="sm">
                    {/* the handler asks for a fresh address and sends the browser to the file */}
                    <a href={`/api/open/exports/${file.id}`} download>
                      <Download aria-hidden /> {t("download")}
                    </a>
                  </Button> : (
                    <>
                      <Badge tone="warning">{t("failedExport")}</Badge>
                      {file.version_id ? (
                        <ActionButton action={makeExport} success={t("made")} variant="outline" size="sm"
                          fields={{ version_id: file.version_id, language: file.language, format: file.format }}>
                          <RotateCcw aria-hidden /> {t("retryExport")}
                        </ActionButton>
                      ) : null}
                    </>
                  )}
                  {file.status === "completed" && file.version_id && partners.jooya && (file.format === "pdf" || file.format === "docx") ? (
                    <ActionButton action={handOver} fields={{ id: file.id }} size="sm" variant="ghost" confirm={{ title: t("toJooya"), description: t("toJooyaBody"), label: t("toJooya") }}>
                      <ArrowUpRight aria-hidden /> {t("toJooya")}
                    </ActionButton>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="p-5 text-sm text-muted sm:px-6">{t("none")}</p>
          )}
          <Pager path="/exports" params={sp} next={next} />
        </Card>
      </div>
    </>
  );
}
