import { ArrowLeft } from "lucide-react";
import { Button } from "@resana/ui/button";
import { Card } from "@resana/ui/card";
import { EmptyState } from "@resana/ui/empty-state";
import { PageHeader } from "@resana/ui/page-header";
import { SectionTitle } from "@resana/ui/section-title";
import { getLocale, getTranslations } from "next-intl/server";
import { ActionButton } from "@/components/action-form";
import { AppLink } from "@/components/app-link";
import { param } from "@/components/pager";
import { PagesView } from "@/components/pages-view";
import { ResumeView } from "@/components/resume-view";
import { ViewTabs } from "@/components/view-tabs";
import { call } from "@/lib/api/raw";
import { unwrap } from "@/lib/api/server";
import { BRAND_ID } from "@/lib/constants";
import { formatter } from "@/lib/format";
import { restoreVersion } from "@/lib/mutations";
import { pageLocale, recordId, type RecordProps, titled } from "@/lib/page";
import type { Preview } from "@/lib/design";
import { type Content, difference, noText, thinned, VERSION_PAGE_SIZE, versionOffset } from "@/lib/resume";
import type { ResumeDetail, Version } from "@/lib/types";
import { Signed } from "@/components/signs";

export const generateMetadata = titled("versions");

export default async function VersionsPage({ params, searchParams }: RecordProps) {
  await pageLocale(params);
  const id = await recordId(params);
  const sp = await searchParams;
  const t = await getTranslations("versions");
  const editor = await getTranslations("editor");
  const f = formatter(await getLocale());
  const path = `/resumes/${id}/versions`;
  const detail = (version: string) =>
    call<{ id: string; version_no: number; content: Content }>("GET", `/v1${path}/${version}`).then(unwrap);
  const selected = param(sp, "version");
  const [resume, linked] = await Promise.all([
    call<ResumeDetail>("GET", `/v1/resumes/${id}`).then(unwrap),
    selected ? recordId(Promise.resolve({ id: selected })).then(detail) : undefined,
  ]);
  const offset = versionOffset(resume.current_version.version_no, linked?.version_no, param(sp, "cursor"));
  const versions = unwrap(await call<Version[]>("GET", `/v1${path}`, { query: { offset, limit: VERSION_PAGE_SIZE } }));
  const chosen = linked ?? (offset && versions[0] ? await detail(versions[0].id) : resume.current_version);
  const grouped = thinned(versions);
  const compact = versions.filter((version) => version.id === chosen.id || grouped.includes(version));
  const showAll = param(sp, "all") === "1";
  const list = showAll ? versions : compact;
  const lang = param(sp, "lang") === "en" || (!param(sp, "lang") && f.locale === "en") ? "en" : "fa";
  const { content } = chosen;
  const empty = noText(content, lang);
  const pages = empty ? undefined : (await call<Preview>("GET", `/v1/resumes/${id}/preview`, { query: { language: lang, version_id: chosen.id }, seconds: 60 })).data;
  const newest = chosen.id === resume.current_version.id;
  const { added, gone } = difference(content, resume.current_version.content, lang);
  const address = (version: string, language = lang) => `${path}?version=${version}&lang=${language}${showAll ? "&all=1" : ""}`;
  const browse = (cursor: number, all = showAll) => `${path}?cursor=${cursor}&lang=${lang}${all ? "&all=1" : ""}`;
  const older = versions.at(-1)?.version_no ?? 1;
  return (
    <>
      <PageHeader
        title={t("title")}
        description={<bdi>{resume.title}</bdi>}
        actions={
          <>
            <Button asChild variant="ghost">
              <AppLink href={`/resumes/${id}`}><ArrowLeft aria-hidden className="rtl:-scale-x-100" /> {t("back")}</AppLink>
            </Button>
            {newest ? null : (
              <ActionButton
                action={restoreVersion}
                fields={{ id, version_id: chosen.id }}
                confirm={{ title: t("restoreTitle"), description: t("restoreBody"), label: t("restore") }}
              >
                {t("restore")}
              </ActionButton>
            )}
          </>
        }
      />
      <div className="grid items-start gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <Card className="overflow-hidden">
          {compact.length < versions.length ? (
            <Button asChild variant="ghost" className="m-2" size="sm">
              <AppLink href={`${path}?version=${chosen.id}&lang=${lang}${showAll ? "" : "&all=1"}`}>{t(showAll ? "group" : "all")}</AppLink>
            </Button>
          ) : null}
          <ul className="max-h-[55vh] divide-y divide-line overflow-y-auto">
            {list.map((v) => (
              <li key={v.id}>
                <AppLink
                  href={address(v.id)}
                  prefetch={false}
                  aria-current={v.id === chosen.id ? "true" : undefined}
                  className="block px-5 py-3 text-sm hover:bg-surface-2 aria-[current=true]:bg-surface-2"
                >
                  <span className="block font-medium">{t("revision", { n: v.version_no })} · {v.id === resume.current_version.id ? t("now") : f.dateTime(v.created_at)}</span>
                  <span className="text-muted">{t.has(`by.${v.created_by}`) ? t(`by.${v.created_by}`) : t("by.user")}</span>
                </AppLink>
              </li>
            ))}
          </ul>
          {offset || older > 1 ? (
            <nav aria-label={t("title")} className="flex justify-between border-t border-line p-3">
              {offset ? <Button asChild variant="ghost" size="sm"><AppLink href={browse(offset - VERSION_PAGE_SIZE)}>{t("newer")}</AppLink></Button> : <span />}
              {older > 1 && offset < 100_000 ? <Button asChild variant="outline" size="sm"><AppLink href={browse(offset + VERSION_PAGE_SIZE)}>{t("older")}</AppLink></Button> : null}
            </nav>
          ) : null}
        </Card>
        <div>
          <ViewTabs
            label={editor("language")}
            current={lang}
            items={[
              { value: "fa", label: editor("fa"), href: address(chosen.id, "fa") },
              { value: "en", label: editor("en"), href: address(chosen.id, "en") },
            ]}
          />
          {newest ? null : (
            <Card className="mb-5 grid gap-4 p-5" data-difference>
              <SectionTitle className="font-semibold">{t("compare")} · {t("revision", { n: chosen.version_no })}</SectionTitle>
              {added.length || gone.length ? (
                ([["added", added], ["gone", gone]] as const).map(([kind, found]) =>
                  found.length ? (
                    <section key={kind}>
                      <h3 className="text-sm font-medium text-muted">{t(kind)}</h3>
                      <ul className="mt-2 grid gap-2 text-sm">
                        {found.map((line, i) => (
                          <li key={i} dir="auto" className={kind === "added" ? "border-s-2 border-line-strong ps-3" : "border-s-2 border-line ps-3 text-muted line-through"}>
                            {line}
                          </li>
                        ))}
                      </ul>
                    </section>
                  ) : null,
                )
              ) : (
                <p className="text-sm text-muted">{t("same")}</p>
              )}
            </Card>
          )}
          {pages ? <PagesView pages={pages} lang={lang} /> : <ResumeView
            content={content}
            lang={lang}
            missing={
              <Card>
                <EmptyState
                  art="document"
                  product={BRAND_ID}
                  locale={f.locale}
                  title={t(`noText.${lang}`)}
                  actions={
                    newest ? (
                      <Button asChild>
                        <AppLink href={`/resumes/${id}?lang=${lang}`}>
                          <Signed>{t("translate")}</Signed>
                        </AppLink>
                      </Button>
                    ) : undefined
                  }
                />
              </Card>
            }
          />}
        </div>
      </div>
    </>
  );
}
