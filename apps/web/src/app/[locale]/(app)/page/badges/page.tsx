import { BadgeCheck, FileText, Plus, Save } from "lucide-react";
import { Card } from "@resana/ui/card";
import { EmptyState } from "@resana/ui/empty-state";
import { PageHeader } from "@resana/ui/page-header";
import { getLocale, getTranslations } from "next-intl/server";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { SelectField, TextField } from "@/components/form-field";
import { Pager, param } from "@/components/pager";
import { Disclosure, Section } from "@/components/parts";
import { call } from "@/lib/api/raw";
import { unwrap } from "@/lib/api/server";
import { BRAND_ID } from "@/lib/constants";
import { historyWindow } from "@/lib/history-window";
import { addBadge, showBadges } from "@/lib/mutations";
import { ResumeField } from "@/components/resume-field";
import { resumeChoices } from "@/lib/resumes";
import { pageLocale, type PageProps, titled } from "@/lib/page";
import type { PageBadge } from "@/lib/types";
import { PageTabs } from "../tabs";

export const generateMetadata = titled("badges");

export default async function BadgesPage({ params, searchParams }: PageProps) {
  await pageLocale(params);
  const t = await getTranslations("badges");
  const common = await getTranslations("common");
  const locale = (await getLocale()) === "en" ? "en" : "fa";
  const editor = await getTranslations("editor");
  const filters = await searchParams;
  const page = historyWindow(param(filters, "cursor"));
  const { items: badges, next } = page.read(unwrap(await call<PageBadge[]>("GET", "/v1/pages/badges", { query: page.query })));
  const resumes = badges.length ? await resumeChoices() : { options: [], total: 0 };
  const date = new Intl.DateTimeFormat(locale === "fa" ? "fa-IR-u-ca-gregory" : "en", { month: "long", year: "numeric", timeZone: "UTC" });
  const number = new Intl.NumberFormat(locale);
  const named = (badge: PageBadge, i: number) => {
    const source = t.has(`kinds.${badge.source}`) ? t(`kinds.${badge.source}` as "kinds.tavan") : badge.kind || badge.source;
    return `${number.format(page.query.offset + i + 1)}. ${source}`;
  };
  return (
    <>
      <PageHeader title={t("title")} description={t("description")} />
      <PageTabs current="badges" />
      {badges.length ? (
        <Section icon={<BadgeCheck aria-hidden />} title={t("choose")} description={next || page.query.offset ? t("scope") : undefined}>
          <ActionForm key={page.query.offset} action={showBadges} success={common("saved")} className="grid gap-3">
            {badges.map((badge, i) => (
              <div key={badge.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-line pb-2">
                <input type="hidden" name="visible" value={badge.id} />
                {badge.shown ? <input type="hidden" name="previously_shown" value={badge.id} /> : null}
                <label className="flex min-h-11 cursor-pointer items-center gap-3">
                  <input key={String(badge.shown)} type="checkbox" name="badge" value={badge.id} defaultChecked={badge.shown} className="size-4 shrink-0 accent-current" />
                  <span className="grid gap-0.5">
                    <span className="font-medium">{named(badge, i)}</span>
                    <span className="text-sm text-muted">{t("received", { date: date.format(new Date(`${badge.date}-01T00:00:00Z`)) })}</span>
                  </span>
                </label>
                {badge.url && /^https?:\/\//i.test(badge.url) ? (
                  <a href={badge.url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center text-sm underline underline-offset-4">
                    {t("open")}<span className="sr-only"> · {named(badge, i)}</span>
                  </a>
                ) : null}
              </div>
            ))}
            <SubmitButton className="justify-self-start"><Save aria-hidden /> {common("save")}</SubmitButton>
          </ActionForm>
          {resumes.options.length ? (
            <Disclosure key={`copy-${page.query.offset}`} icon={<FileText aria-hidden />} title={t("copyBadge")} description={t("toResumeBody")}>
              <ActionForm action={addBadge} success={t("added")} className="grid gap-4 sm:grid-cols-2">
                <SelectField
                  name="id"
                  label={t("credential")}
                  options={badges.map((badge, i) => ({ value: badge.id, label: named(badge, i) }))}
                />
                <ResumeField name="resume_id" label={t("resume")} resumes={resumes} />
                <SelectField name="language" label={editor("language")} defaultValue={locale} options={(["fa", "en"] as const).map((value) => ({ value, label: editor(value) }))} />
                <TextField name="name" label={t("name")} hint={t("nameHint")} required maxLength={120} />
                <SubmitButton className="justify-self-start"><Plus aria-hidden /> {t("add")}</SubmitButton>
              </ActionForm>
            </Disclosure>
          ) : null}
        </Section>
      ) : (
        <Card>
          <EmptyState art="shield" product={BRAND_ID} locale={locale} title={t("empty")} description={t("emptyBody")} />
        </Card>
      )}
      <Pager path="/page/badges" params={filters} next={next} />
    </>
  );
}
