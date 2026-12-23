import { Alert } from "@resana/ui/alert";
import { Button } from "@resana/ui/button";
import { CopyButton } from "@resana/ui/copy-button";
import { PageHeader } from "@resana/ui/page-header";
import { ChartNoAxesColumn, ExternalLink, Globe, SlidersHorizontal } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { ActionButton } from "@/components/action-form";
import { AppLink } from "@/components/app-link";
import { Section } from "@/components/parts";
import { ProductFigure } from "@/components/product-figure";
import { Status } from "@/components/status";
import { call } from "@/lib/api/raw";
import { unwrap } from "@/lib/api/server";
import { formatter } from "@/lib/format";
import { unpublishPage } from "@/lib/mutations";
import { resumeChoices } from "@/lib/resumes";
import { pageLocale, type PageProps, titled } from "@/lib/page";
import type { Page, Visits } from "@/lib/types";
import { PageForm, PublishForm } from "./page-form";
import { PageTabs } from "./tabs";
import { Signed } from "@/components/signs";

export const generateMetadata = titled("page");

export default async function MyPage({ params }: PageProps) {
  await pageLocale(params);
  const t = await getTranslations("page");
  const f = formatter(await getLocale());
  const [page, visits] = await Promise.all([
    call<Page>("GET", "/v1/pages").then(unwrap),
    call<Visits>("GET", "/v1/pages/stats").then(unwrap),
  ]);
  const resumes = await resumeChoices({ chosen: page.resume_id });
  const most = Math.max(1, ...visits.days.map((day) => day.visits));
  const live = page.status === "published" || page.status === "unlisted";
  return (
    <>
      <div className="workspace-intro section-intro">
        <PageHeader title={t("title")} description={t("description")} />
        <ProductFigure panel scene="page" />
      </div>
      <PageTabs current="page" />
      {page.status === "suspended" ? (
        <Alert
          tone="danger"
          className="mb-5"
          title={t("suspended")}
          action={
            <Button asChild size="sm" variant="outline">
              <AppLink href="/support">
                <Signed>{t("appeal")}</Signed>
              </AppLink>
            </Button>
          }
        >
          <span dir="auto">{page.suspended_reason}</span>
        </Alert>
      ) : null}
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Section icon={<SlidersHorizontal aria-hidden />} title={t("settings")}>
          <PageForm page={page} resumes={resumes} />
        </Section>
        <Section icon={<Globe aria-hidden />} title={t("publishing")} actions={page.configured ? <Status value={page.status} /> : null}>
          {!page.configured ? (
            <p className="text-sm text-muted">{t("saveFirst")}</p>
          ) : (
            <>
              <p dir="ltr" className="text-sm [overflow-wrap:anywhere] rtl:text-right">
                {page.url}
              </p>
              {live ? (
                <>
                  <p className="text-sm text-muted">{t(page.status === "published" ? "isPublic" : "isUnlisted", { date: f.date(page.published_at) })}</p>
                  <div className="flex flex-wrap gap-2">
                    <Button asChild variant="outline">
                      <a href={page.url} target="_blank" rel="noreferrer">
                        <ExternalLink aria-hidden /> {t("view")}
                      </a>
                    </Button>
                    <CopyButton text={page.url ?? ""} label={t("copy")} />
                    <ActionButton action={unpublishPage} variant="ghost" success={t("closed")} confirm={{ title: t("close"), description: t("closeBody"), label: t("close"), tone: "danger" }}>
                      {t("close")}
                    </ActionButton>
                  </div>
                </>
              ) : null}
              {page.status === "suspended" ? null : page.resume_id ? <PublishForm key={page.resume_id} live={live} page={page} /> : <p className="text-sm text-muted">{t("chooseFirst")}</p>}
            </>
          )}
        </Section>
        {live || visits.total ? (
          <div className="lg:col-span-2">
          <Section icon={<ChartNoAxesColumn aria-hidden />} title={t("visits")} description={t("visitsHow")}>
            {visits.total ? (
              <>
                <dl className="flex flex-wrap gap-x-10 gap-y-3">
                  {([["visitsRecent", visits.recent], ["visitsTotal", visits.total]] as const).map(([label, n]) => (
                    <div key={label}>
                      <dt className="text-sm text-muted">{t(label)}</dt>
                      <dd className="text-2xl font-semibold">{f.number(n)}</dd>
                    </div>
                  ))}
                </dl>
                <ul className="flex h-24 items-end gap-1" aria-label={t("visitsRecent")}>
                  {visits.days.map((day) => (
                    <li key={day.date} title={t("visitsDay", { date: f.date(day.date), n: day.visits })} className="flex h-full flex-1 items-end">
                      <span className="sr-only">{t("visitsDay", { date: f.date(day.date), n: day.visits })}</span>
                      <span aria-hidden className={day.visits ? "w-full rounded-sm bg-product" : "w-full rounded-sm bg-line"} style={{ height: `${Math.max(3, (day.visits / most) * 100)}%` }} />
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="text-sm text-muted">{t("visitsNone")}</p>
            )}
          </Section>
          </div>
        ) : null}
      </div>
    </>
  );
}
