import { ArrowLeft, Check, FileText, GitCompareArrows } from "lucide-react";
import { Badge } from "@resana/ui/badge";
import { Button } from "@resana/ui/button";
import { Card } from "@resana/ui/card";
import { PageHeader } from "@resana/ui/page-header";
import { SectionTitle } from "@resana/ui/section-title";
import { getLocale, getTranslations } from "next-intl/server";
import { ActionButton, ActionForm, SubmitButton } from "@/components/action-form";
import { AppLink } from "@/components/app-link";
import { param } from "@/components/pager";
import { Section } from "@/components/parts";
import { ViewTabs } from "@/components/view-tabs";
import { call } from "@/lib/api/raw";
import { unwrap } from "@/lib/api/server";
import { takeFromBase } from "@/lib/mutations";
import { pageLocale, recordId, type RecordProps, titled } from "@/lib/page";
import { type Content, difference, type Item, type Lang, LISTS, lines } from "@/lib/resume";
import type { BaseChanges, BaseOffer } from "@/lib/types";

export const generateMetadata = titled("base");

/** An offer's value as the lines a reader sees. */
function words(offer: BaseOffer, side: "before" | "after", lang: Lang): string[] {
  const value = offer[side];
  if (value === null || value === undefined) return [];
  // the photo is a record of its own; its number says nothing to a person
  if (offer.section === "basics") return offer.title === "photo" ? [] : lines({ basics: { [offer.title]: value } } as Content, lang);
  return (LISTS as readonly string[]).includes(offer.section) ? lines({ [offer.section]: [value as Item] }, lang) : [];
}

/** A copy made for a job beside the résumé it came from: what changed there since, and how the two differ now. */
export default async function BasePage({ params, searchParams }: RecordProps) {
  await pageLocale(params);
  const id = await recordId(params);
  const lang: Lang = (param(await searchParams, "lang") ?? (await getLocale())) === "en" ? "en" : "fa";
  const t = await getTranslations("base");
  const editor = await getTranslations("editor");
  const found = unwrap(await call<BaseChanges>("GET", `/v1/resumes/${id}/base`));
  const { added, gone } = difference(found.base_content, found.content, lang);
  const hidden = { id, base_version_id: found.base.version_id };
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title={t("title")}
        description={t.rich("description", { title: found.base.title, name: (text) => <bdi>{text}</bdi> })}
        actions={
          <>
            <Button asChild variant="ghost">
              <AppLink href={`/resumes/${id}`}><ArrowLeft aria-hidden className="rtl:-scale-x-100" /> {t("copy")}</AppLink>
            </Button>
            <Button asChild variant="outline">
              <AppLink href={`/resumes/${found.base.id}`}><FileText aria-hidden /> {t("openBase")}</AppLink>
            </Button>
          </>
        }
      />
      <ViewTabs
        label={editor("language")}
        current={lang}
        items={(["fa", "en"] as const).map((value) => ({ value, label: editor(value), href: `/resumes/${id}/base?lang=${value}` }))}
      />
      <div className="grid gap-5">
        <Section icon={<GitCompareArrows aria-hidden />} title={t("offers")} description={found.offers.length ? t("offersBody") : t("none")}>
          {found.offers.length ? (
            <ActionForm action={takeFromBase} success={t("taken")} className="grid gap-4">
              <input type="hidden" name="id" value={id} />
              <input type="hidden" name="base_version_id" value={hidden.base_version_id} />
              <ul className="divide-y divide-line">
                {found.offers.map((offer) => {
                  const [before, after] = [words(offer, "before", lang), words(offer, "after", lang)];
                  const same = JSON.stringify(before) === JSON.stringify(after);
                  return (
                    <li key={offer.id}>
                      <label className="flex cursor-pointer gap-3 py-4" data-offer={offer.kind}>
                        <input type="checkbox" name="take" value={offer.id} className="mt-1 size-4 shrink-0 accent-current" />
                        <span className="grid min-w-0 flex-1 gap-1.5 text-sm">
                          <span className="flex flex-wrap items-center gap-2 font-medium">
                            {editor(`sections.${offer.section}` as "sections.basics")}
                            <Badge>{t(`kinds.${offer.kind}`)}</Badge>
                            {offer.own ? <Badge tone="warning">{t("own")}</Badge> : null}
                          </span>
                          {before.filter((line) => !after.includes(line)).map((line, i) => (
                            <span key={`b${i}`} dir="auto" className="border-s-2 border-line ps-3 text-muted line-through [overflow-wrap:anywhere]">
                              {line}
                            </span>
                          ))}
                          {after.filter((line) => !before.includes(line)).map((line, i) => (
                            <span key={`a${i}`} dir="auto" className="border-s-2 border-line-strong ps-3 [overflow-wrap:anywhere]">
                              {line}
                            </span>
                          ))}
                          {same ? <span className="text-muted">{t("elsewhere")}</span> : null}
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
              <SubmitButton className="justify-self-start"><Check aria-hidden /> {t("take")}</SubmitButton>
            </ActionForm>
          ) : null}
          {found.offers.length ? (
            <ActionButton action={takeFromBase} fields={{ ...hidden, leave: "1" }} variant="ghost" size="sm" className="justify-self-start" confirm={{ title: t("leaveTitle"), description: t("leaveBody"), label: t("leave") }}>
              {t("leave")}
            </ActionButton>
          ) : null}
        </Section>
        <Card className="grid gap-4 p-5 sm:p-6" data-difference>
          <SectionTitle className="font-semibold">{t("differences")}</SectionTitle>
          {added.length || gone.length ? (
            ([["added", added], ["gone", gone]] as const).map(([kind, list]) =>
              list.length ? (
                <section key={kind}>
                  <h3 className="text-sm font-medium text-muted">{t(kind)}</h3>
                  <ul className="mt-2 grid gap-2 text-sm">
                    {list.map((line, i) => (
                      <li key={i} dir="auto" className="border-s-2 border-line-strong ps-3 [overflow-wrap:anywhere]">
                        {line}
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null,
            )
          ) : (
            <p className="text-sm text-muted">{t("sameWords")}</p>
          )}
        </Card>
      </div>
    </div>
  );
}
