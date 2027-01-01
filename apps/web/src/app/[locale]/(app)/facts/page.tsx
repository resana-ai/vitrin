import { Button } from "@resana/ui/button";
import { Card } from "@resana/ui/card";
import { EmptyState } from "@resana/ui/empty-state";
import { HistoryFinder } from "@/components/history-finder";
import { PageHeader } from "@resana/ui/page-header";
import { SectionTitle } from "@resana/ui/section-title";
import { Check, Trash2, X } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { ActionButton } from "@/components/action-form";
import { AppLink } from "@/components/app-link";
import { Pager, param } from "@/components/pager";
import { ProductFigure } from "@/components/product-figure";
import { Status } from "@/components/status";
import { ViewTabs } from "@/components/view-tabs";
import { call } from "@/lib/api/raw";
import { getPartners } from "@/lib/partners";
import { optional, unwrap } from "@/lib/api/server";
import { BRAND_ID } from "@/lib/constants";
import { FACT_TYPES, factDates, factNote, factTitle } from "@/lib/facts";
import { formatter } from "@/lib/format";
import { addMilestone, confirmFact, deleteFact, putAwayMilestone, rejectFact } from "@/lib/mutations";
import { pageLocale, type PageProps, titled } from "@/lib/page";
import type { Fact, Milestone } from "@/lib/types";
import { FactForm } from "./fact-form";
import { Signed } from "@/components/signs";

export const generateMetadata = titled("facts");

const PAGE = 100;
const VIEWS = ["confirmed", "pending", "rejected"] as const;

export default async function FactsPage({ params, searchParams }: PageProps) {
  await pageLocale(params);
  const t = await getTranslations("facts");
  const common = await getTranslations("common");
  const f = formatter(await getLocale());
  const asked = param(await searchParams, "view");
  const view = VIEWS.find((value) => value === asked) ?? "confirmed";
  const sp = await searchParams;
  const cursor = Number(param(sp, "cursor"));
  const offset = Number.isSafeInteger(cursor) && cursor >= 0 && cursor <= 100_000 && cursor % PAGE === 0 ? cursor : 0;
  const [read, unread] = await Promise.all([
    call<Fact[]>("GET", "/v1/facts", { query: { status_filter: view, limit: PAGE + 1, offset } }).then(unwrap),
    view === "pending" ? undefined : call<Fact[]>("GET", "/v1/facts", { query: { status_filter: "pending", limit: 200 } }).then(unwrap),
  ]);
  const shown = read.slice(0, PAGE);
  const [steps, partners] = view === "confirmed" ? await Promise.all([call<Milestone[]>("GET", "/v1/milestones").then(optional), getPartners()]) : [null, {}];
  const waiting = (unread ?? shown).length;
  return (
    <>
      <div className="workspace-intro section-intro">
        <PageHeader title={t("title")} description={t("description")} actions={<FactForm />} />
        <ProductFigure panel scene="facts" />
      </div>
      <HistoryFinder kind="facts" key={view} state={view} fa={f.locale === "fa"} />
      <ViewTabs
        label={t("title")}
        current={view}
        items={[
          ...VIEWS.map((value) => ({
            value,
            label: value === "pending" && waiting ? `${t("views.pending")} (${f.number(waiting)})` : t(`views.${value}`),
            href: value === "confirmed" ? "/facts" : `/facts?view=${value}`,
          })),
          { value: "glossary", label: t("views.glossary"), href: "/facts/glossary" },
        ]}
      />
      {steps?.length ? (
        <Card className="mb-5">
          <div className="border-b border-line px-4 py-3 sm:px-6">
            <SectionTitle className="font-semibold">{t("masir.title")}</SectionTitle>
            <p className="mt-1 text-sm text-muted">{t("masir.body")}</p>
          </div>
          <ul className="divide-y divide-line">
            {steps.map((step) => (
              <li key={step.id} className="flex flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
                <div className="min-w-0 flex-1 basis-56">
                  <p className="font-medium">{step.skills ? f.list(step.skills.map((skill) => skill[f.locale])) || t("masir.noSkills") : t("masir.unnamed")}</p>
                  <p className="text-sm text-muted">{t("masir.done", { date: f.date(step.finished_at) })}</p>
                </div>
                {partners.masir ? (
                  <Button asChild variant="ghost" size="sm">
                    <a href={`${partners.masir.url}/roadmaps/${step.roadmap_id}/${step.milestone_id}`}>
                      <Signed>{t("masir.open")}</Signed>
                    </a>
                  </Button>
                ) : null}
                {step.skills?.length ? (
                  <ActionButton action={addMilestone} fields={{ id: step.id }} size="sm" variant="outline" success={t("masir.added")}>
                    {t("masir.add")}
                  </ActionButton>
                ) : null}
                <ActionButton action={putAwayMilestone} fields={{ id: step.id }} size="sm" variant="ghost">
                  {t("masir.away")}
                </ActionButton>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
      {shown.length ? (
        <div className="grid gap-5">
          {FACT_TYPES.map((type) => ({ type, items: shown.filter((fact) => fact.type === type) }))
            .filter((group) => group.items.length)
            .map(({ type, items }) => (
              <Card key={type}>
                <h2 className="border-b border-line px-4 py-3 font-semibold sm:px-6">{t(`types.${type}`)}</h2>
                <ul className="divide-y divide-line">
                  {items.map((fact) => {
                    const name = factTitle(fact, f.locale);
                    const note = factNote(fact, f.locale);
                    const [from, to] = factDates(fact, f.locale).map(f.month);
                    return (
                      <li key={fact.id} id={`record-${fact.id}`} className="scroll-mt-24 target:ring-2 target:ring-inset target:ring-current flex flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
                        <div className="min-w-0 flex-1 basis-56">
                          <p className="font-medium [overflow-wrap:anywhere]">
                            <bdi>{name}</bdi>
                          </p>
                          {from || to ? <p className="text-sm text-muted">{[from, to].filter(Boolean).join(" – ")}</p> : null}
                          {note ? (
                            <p dir="auto" className="text-sm text-muted">
                              {note}
                            </p>
                          ) : null}
                        </div>
                        {fact.evidence_ref?.startsWith("masir:") ? <span className="text-sm text-muted">{t("masir.from")}</span> : fact.provenance !== "manual" && t.has(`from.${fact.provenance}`) ? <span className="text-sm text-muted">{t(`from.${fact.provenance}`)}</span> : null}
                        {view === "confirmed" ? null : <Status value={fact.status} />}
                        <span className="flex">
                          {view !== "confirmed" ? (
                            <ActionButton action={confirmFact} fields={{ id: fact.id }} variant="ghost" size="icon" aria-label={t("confirm", { name })}>
                              <Check aria-hidden />
                            </ActionButton>
                          ) : null}
                          {view === "pending" ? (
                            <ActionButton action={rejectFact} fields={{ id: fact.id }} variant="ghost" size="icon" aria-label={t("reject", { name })}>
                              <X aria-hidden />
                            </ActionButton>
                          ) : null}
                          <FactForm fact={fact} name={name} />
                          <ActionButton
                            action={deleteFact}
                            fields={{ id: fact.id }}
                            variant="ghost"
                            size="icon"
                            aria-label={t("remove", { name })}
                            confirm={{ title: t("remove", { name }), description: t("removeBody"), label: common("delete"), tone: "danger" }}
                          >
                            <Trash2 aria-hidden />
                          </ActionButton>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </Card>
            ))}
          <Pager path="/facts" params={sp} next={read.length > PAGE && offset < 100_000 ? String(offset + PAGE) : null} />
        </div>
      ) : (
        <Card>
          <EmptyState
            art="people"
            product={BRAND_ID}
            locale={f.locale}
            title={t(`empty.${view}`)}
            description={t(`emptyBody.${view}`)}
            actions={
              <Button asChild variant="outline">
                <AppLink href="/import">
                  <Signed>{t("import")}</Signed>
                </AppLink>
              </Button>
            }
          />
        </Card>
      )}
    </>
  );
}
