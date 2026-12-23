import { Check, CircleHelp, ExternalLink, FileDown, FileText, GitCompareArrows, ListChecks, PenLine } from "lucide-react";
import { Badge } from "@resana/ui/badge";
import { Button } from "@resana/ui/button";
import { PageHeader } from "@resana/ui/page-header";
import { getLocale, getTranslations } from "next-intl/server";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { AppLink } from "@/components/app-link";
import { ReviewLink } from "@/components/copilot-review";
import { Section } from "@/components/parts";
import { ResumeView } from "@/components/resume-view";
import { call } from "@/lib/api/raw";
import { optional, unwrap } from "@/lib/api/server";
import { copilotContext } from "@/lib/copilot";
import { formatter } from "@/lib/format";
import { confirmSkills } from "@/lib/mutations";
import { pageLocale, recordId, type RecordProps, titled } from "@/lib/page";
import { getPartners } from "@/lib/partners";
import { getMe } from "@/lib/session";
import type { Partners, ResumeDetail, Suggestion as Offer, Tailoring } from "@/lib/types";
import { Suggestion } from "./suggestion";

export const generateMetadata = titled("tailoring");

export default async function TailoringPage({ params }: RecordProps) {
  await pageLocale(params);
  const id = await recordId(params);
  const t = await getTranslations("tailoring");
  const f = formatter(await getLocale());
  const item = unwrap(await call<Tailoring>("GET", `/v1/tailorings/${id}`));
  const [resume, waiting, partners, me] = await Promise.all([
    call<ResumeDetail>("GET", `/v1/resumes/${item.variant_id}`).then(optional),
    call<Offer[]>("GET", "/v1/suggestions", { query: { resume_id: item.variant_id } }).then(optional),
    item.jaryan_job_id ? getPartners() : ({} as Partners),
    getMe(),
  ]);
  const open = new Set((waiting ?? []).map((offer) => offer.id));
  const offers = item.changes.filter((change) => change.change === "suggested" && change.suggestion_id && open.has(change.suggestion_id));
  const reordered = item.changes.some((change) => change.change === "reordered");
  const { have, maybe, missing } = item.coverage;
  const total = have.length + maybe.length + missing.length;
  return (
    <>
      <PageHeader
        title={<bdi>{f.list([item.job_title, item.company]) || t("untitled")}</bdi>}
        description={total ? t("covered", { have: have.length, total }) : t("unrated")}
        actions={
          <>
            {partners.jaryan ? (
              <Button asChild variant="ghost">
                <a href={`${partners.jaryan.url}/jobs/${item.jaryan_job_id}`}><ExternalLink aria-hidden /> {t("openJob")}</a>
              </Button>
            ) : null}
            <Button asChild variant="outline">
              <AppLink href={`/letters?tailoring=${id}`}><PenLine aria-hidden /> {t("letter")}</AppLink>
            </Button>
            {resume ? (
              <>
                <Button asChild variant="outline">
                  <AppLink href={`/exports?resume=${item.variant_id}`}><FileDown aria-hidden /> {t("file")}</AppLink>
                </Button>
                <Button asChild>
                  <AppLink href={`/resumes/${item.variant_id}`}><FileText aria-hidden /> {t("open")}</AppLink>
                </Button>
              </>
            ) : null}
          </>
        }
      />
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <div className="grid gap-5">
          <Section icon={<ListChecks aria-hidden />} title={t("requirements")}>
            {!total ? (
              <div className="grid justify-items-start gap-3">
                <p className="text-sm text-muted">{t("requirementsHint")}</p>
                <Button asChild variant="outline" size="sm">
                  <AppLink href={`/tailor?resume=${item.master_id}`}>
                    <GitCompareArrows aria-hidden /> {t("newComparison")}
                  </AppLink>
                </Button>
              </div>
            ) : null}
            {(
              [
                ["have", have, "product"],
                ["maybe", maybe, "warning"],
                ["missing", missing, "neutral"],
              ] as const
            ).map(([name, words, tone]) =>
              words.length ? (
                <div key={name}>
                  <h3 className="mb-2 text-sm text-muted">{t(`coverage.${name}`)}</h3>
                  <ul className="flex flex-wrap gap-2">
                    {words.map((word) => (
                      <li key={word}>
                        <Badge tone={tone}>
                          <bdi>{word}</bdi>
                        </Badge>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null,
            )}
            {item.confirmed_from_facts?.length ? (
              <div role="status" className="grid gap-1 border-t border-line pt-3 text-sm">
                <p>{t("confirmedNames", { names: f.list(item.confirmed_from_facts) })}</p>
                <p className="text-muted">{t("factsOnly")}</p>
                <AppLink href="/facts" className="inline-flex min-h-11 items-center justify-self-start underline underline-offset-4">
                  {t("reviewFacts")}
                </AppLink>
              </div>
            ) : null}
          </Section>
          {item.needs_confirmation.length ? (
            <Section icon={<CircleHelp aria-hidden />} title={t("confirmTitle")} description={t("confirmBody")}>
              <ActionForm action={confirmSkills} success={t("confirmed")} reset className="grid gap-3">
                <input name="id" type="hidden" value={item.tailoring_id} />
                <div className="flex flex-wrap gap-x-5 gap-y-2">
                  {item.needs_confirmation.map((word) => (
                    <label key={word} className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
                      <input type="checkbox" name="skill" value={word} className="size-4 accent-current" />
                      <bdi>{word}</bdi>
                    </label>
                  ))}
                </div>
                <SubmitButton variant="outline" className="justify-self-start">
                  <Check aria-hidden /> {t("confirm")}
                </SubmitButton>
              </ActionForm>
            </Section>
          ) : null}
          <Section icon={<GitCompareArrows aria-hidden />} title={t("changes")} description={reordered ? t("reordered") : t("notReordered")}>
            {resume && offers.length ? (
              <ul className="grid gap-4">
                {offers.map((change) => (
                  <li key={change.suggestion_id}>
                    <Suggestion id={change.suggestion_id!} resumeId={item.variant_id} version={resume.version} before={change.before ?? ""} after={change.after ?? ""} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">{item.mode === "balanced" ? t("noOffers") : t("orderOnly")}</p>
            )}
          </Section>
          <ReviewLink locale={f.locale} context={copilotContext(me?.org_id, me?.orgs)} topic="job_search" />
        </div>
        {resume ? <ResumeView content={resume.current_version.content} lang={item.language} /> : <p className="text-sm text-muted">{t("resumeGone")}</p>}
      </div>
    </>
  );
}
