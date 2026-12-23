import { Briefcase, ClipboardPaste, ExternalLink, Plus, ScanSearch } from "lucide-react";
import { Alert } from "@resana/ui/alert";
import { Button } from "@resana/ui/button";
import { Card } from "@resana/ui/card";
import { PageHeader } from "@resana/ui/page-header";
import { SectionTitle } from "@resana/ui/section-title";
import { getLocale, getTranslations } from "next-intl/server";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { AppLink } from "@/components/app-link";
import { AreaField, SelectField, TextField } from "@/components/form-field";
import { param } from "@/components/pager";
import { Section } from "@/components/parts";
import { Working } from "@/components/working";
import { ProductFigure } from "@/components/product-figure";
import { call } from "@/lib/api/raw";
import { unwrap } from "@/lib/api/server";
import { formatter } from "@/lib/format";
import { tailorResume } from "@/lib/mutations";
import { ResumeField } from "@/components/resume-field";
import { resumeChoices } from "@/lib/resumes";
import { pageLocale, type PageProps, titled } from "@/lib/page";
import { getPartners } from "@/lib/partners";
import type { Entitlements, Job, Partners, Tailoring } from "@/lib/types";

export const generateMetadata = titled("tailoring");

export default async function TailorPage({ params, searchParams }: PageProps) {
  await pageLocale(params);
  const t = await getTranslations("tailoring");
  const editor = await getTranslations("editor");
  const f = formatter(await getLocale());
  const sp = await searchParams;
  const chosen = param(sp, "resume");
  const jobId = param(sp, "job");
  const [masters, earlier, plan, job, partners] = await Promise.all([
    resumeChoices({ kind: "master", chosen }),
    call<Tailoring[]>("GET", "/v1/tailorings").then(unwrap),
    call<Entitlements>("GET", "/v1/me/entitlements").then(unwrap),
    jobId ? call<Job>("GET", `/v1/jobs/${encodeURIComponent(jobId)}`).then(({ data }) => data) : undefined,
    jobId ? getPartners() : ({} as Partners),
  ]);
  const limit = plan.limits.tailorings_per_month;
  const left = limit === null || limit === undefined ? null : Math.max(0, limit - plan.usage.tailorings_per_month);
  return (
    <>
      <div className="workspace-intro section-intro">
        <PageHeader title={t("title")} description={t("description")} />
        <ProductFigure panel scene="tailor" />
      </div>
      <Working kinds={["tailor"]} />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Section icon={<Briefcase aria-hidden />} title={t("job")} description={left === null ? undefined : t("left", { n: left })}>
          {left === 0 ? (
            <Alert tone="warning" title={t("usedUp")}>
              {t("usedUpBody")}
            </Alert>
          ) : masters.options.length ? (
            <ActionForm action={tailorResume} className="grid gap-4">
              {job ? (
                <div className="grid gap-2 rounded-control border border-line p-4" data-jaryan-job={job.id}>
                  <input type="hidden" name="jaryan_job_id" value={job.id} />
                  <p className="text-sm text-muted">{t("fromJaryan")}</p>
                  <p className="font-medium">
                    <bdi>{f.list([job.title, job.company])}</bdi>
                  </p>
                  {job.closed ? <p className="text-sm">{t("jobClosed")}</p> : null}
                  {job.summary_only ? <p className="text-sm text-muted">{t("summaryOnly")}</p> : null}
                  <div className="flex flex-wrap gap-2">
                    {partners.jaryan ? (
                      <Button asChild size="sm" variant="outline">
                        <a href={`${partners.jaryan.url}/jobs/${job.id}`}><ExternalLink aria-hidden /> {t("openJob")}</a>
                      </Button>
                    ) : null}
                    <Button asChild size="sm" variant="ghost">
                      <AppLink href="/tailor"><ClipboardPaste aria-hidden /> {t("pasteInstead")}</AppLink>
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  {jobId ? <Alert tone="warning" title={t("jobUnread")}>{t("jobUnreadBody")}</Alert> : null}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <TextField name="job_title" label={t("jobTitle")} maxLength={255} />
                    <TextField name="company" label={t("company")} maxLength={255} />
                  </div>
                  <AreaField name="job_text" label={t("jobText")} hint={t("jobTextHint")} rows={9} minLength={30} maxLength={15000} required dir="auto" />
                </>
              )}
              <div className="grid gap-4 sm:grid-cols-3">
                <ResumeField name="master_id" label={t("resume")} kind="master" defaultValue={chosen} resumes={masters} />
                <SelectField
                  name="language"
                  label={editor("language")}
                  defaultValue={f.locale}
                  options={[
                    { value: "fa", label: editor("fa") },
                    { value: "en", label: editor("en") },
                  ]}
                />
                <SelectField
                  name="mode"
                  label={t("mode")}
                  defaultValue="balanced"
                  options={[
                    { value: "balanced", label: t("modes.balanced") },
                    { value: "conservative", label: t("modes.conservative") },
                  ]}
                />
              </div>
              <SubmitButton className="justify-self-start"><ScanSearch aria-hidden /> {t("start")}</SubmitButton>
              <p className="text-sm text-muted">{t("wait")}</p>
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
          <SectionTitle className="border-b border-line p-5 font-semibold sm:px-6">{t("earlier")}</SectionTitle>
          {earlier.length ? (
            <ul className="divide-y divide-line">
              {earlier.map((item) => {
                const total = item.coverage.have.length + item.coverage.maybe.length + item.coverage.missing.length;
                return (
                  <li key={item.tailoring_id}>
                    <AppLink href={`/tailor/${item.tailoring_id}`} className="block px-5 py-4 hover:bg-surface-2 sm:px-6">
                      <span className="block font-medium">
                        <bdi>{f.list([item.job_title, item.company]) || t("untitled")}</bdi>
                      </span>
                      <span className="text-sm text-muted">
                        {t("covered", { have: item.coverage.have.length, total })} · {f.date(item.created_at)}
                      </span>
                    </AppLink>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="p-5 text-sm text-muted sm:px-6">{t("none")}</p>
          )}
        </Card>
      </div>
    </>
  );
}
