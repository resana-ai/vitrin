import { Check, ListChecks, RotateCcw, UserRound } from "lucide-react";
import { Alert } from "@resana/ui/alert";
import { Button } from "@resana/ui/button";
import { Card } from "@resana/ui/card";
import { PageHeader } from "@resana/ui/page-header";
import { getLocale, getTranslations } from "next-intl/server";
import { ActionButton, ActionForm, SubmitButton } from "@/components/action-form";
import { AppLink } from "@/components/app-link";
import { Refresh } from "@/components/live";
import { Section } from "@/components/parts";
import { Status } from "@/components/status";
import { call } from "@/lib/api/raw";
import { unwrap } from "@/lib/api/server";
import { FACT_TYPES, factDates, factNote, factTitle } from "@/lib/facts";
import { formatter } from "@/lib/format";
import { applyImport, discardImport, retryImport } from "@/lib/mutations";
import { pageLocale, recordId, type RecordProps, titled } from "@/lib/page";
import type { Fact, Import } from "@/lib/types";
import { MakeResume } from "./make-resume";

export const generateMetadata = titled("imports");

export default async function ImportReview({ params }: RecordProps) {
  await pageLocale(params);
  const id = await recordId(params);
  const t = await getTranslations("imports");
  const facts = await getTranslations("facts");
  const common = await getTranslations("common");
  const f = formatter(await getLocale());
  const task = unwrap(await call<Import & { facts: Fact[] }>("GET", `/v1/imports/${id}`));
  const repeated = new Set((task.conflicts ?? []).map((conflict) => conflict.type)).size;
  const groups = FACT_TYPES.map((type) => ({ type, items: task.facts.filter((fact) => fact.type === type) })).filter((group) => group.items.length);
  const basics = Object.entries(task.extraction?.basics ?? {}).filter(([key, value]) => value && t.has(`basics.${key}`));
  const open = task.status === "ready";
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title={t(`kinds.${task.kind}`)}
        description={f.dateTime(task.created_at)}
        meta={<Status value={task.status === "scanning" && task.error === "document_service_unavailable" ? "readerUnavailable" : task.status} />}
        actions={
          open || task.status === "parsing" ? (
            <ActionButton action={discardImport} fields={{ id }} variant="ghost" success={t("discarded")} confirm={{ title: t("discard"), description: t("discardBody"), label: t("discard"), tone: "danger" }}>
              {t("discard")}
            </ActionButton>
          ) : null
        }
      />
      {task.status === "parsing" ? (
        <Alert title={t("parsing")}>
          <Refresh seconds={4} />
        </Alert>
      ) : task.status === "scanning" ? (
        <Alert
          tone="warning"
          title={t(task.error === "document_service_unavailable" ? "readerUnavailable" : "scanning")}
          action={
            <ActionButton action={retryImport} fields={{ id }} size="sm" variant="outline">
              {t("retry")}
            </ActionButton>
          }
        />
      ) : task.status === "failed" ? (
        <Alert
          tone="danger"
          title={t.has(`errors.${task.error}`) ? t(`errors.${task.error}`) : t("errors.other")}
          action={
            <Button asChild size="sm" variant="outline">
              <AppLink href="/import"><RotateCcw aria-hidden /> {t("another")}</AppLink>
            </Button>
          }
        />
      ) : task.status === "discarded" ? (
        <Alert title={t("discarded")} />
      ) : (
        <ActionForm action={applyImport} className="grid gap-5">
          <input type="hidden" name="id" value={id} />
          {task.extraction?.method === "basic" ? <Alert tone="warning" title={t("basic")} /> : null}
          {repeated ? <Alert title={t("repeated")} /> : null}
          {basics.length ? (
            <Section icon={<UserRound aria-hidden />} title={t("person")} description={open ? t("personBody") : undefined}>
              <dl className="grid gap-3 text-sm sm:grid-cols-2">
                {basics.map(([key, value]) => (
                  <div key={key}>
                    <dt className="text-muted">{t(`basics.${key}`)}</dt>
                    <dd className="font-medium [overflow-wrap:anywhere]">
                      <bdi>{String(value)}</bdi>
                    </dd>
                  </div>
                ))}
              </dl>
            </Section>
          ) : null}
          {groups.map(({ type, items }) => (
            <Card key={type}>
              <h2 className="border-b border-line p-4 font-semibold sm:px-6">{facts(`types.${type}`)}</h2>
              <ul className="divide-y divide-line">
                {items.map((fact) => {
                  const [from, to] = factDates(fact, f.locale).map(f.month);
                  const note = factNote(fact, f.locale);
                  return (
                    <li key={fact.id}>
                      <label className="flex cursor-pointer gap-3 p-4 hover:bg-surface-2 sm:px-6">
                        {open ? <input type="checkbox" name="fact_id" value={fact.id} defaultChecked={(fact.confidence ?? 0) >= 0.9} className="mt-1 size-4 shrink-0 accent-current" /> : null}
                        <span className="min-w-0 flex-1">
                          <span className="block font-medium [overflow-wrap:anywhere]">
                            <bdi>{factTitle(fact, f.locale)}</bdi>
                          </span>
                          {from || to ? <span className="block text-sm text-muted">{[from, to].filter(Boolean).join(" – ")}</span> : null}
                          {note ? (
                            <span dir="auto" className="block text-sm text-muted">
                              {note}
                            </span>
                          ) : null}
                        </span>
                        {open && (fact.confidence ?? 0) < 0.9 ? <span className="shrink-0 text-sm text-muted">{t("unsure")}</span> : null}
                        {open ? null : <Status value={fact.status} />}
                      </label>
                    </li>
                  );
                })}
              </ul>
            </Card>
          ))}
          {!groups.length && open ? <Alert tone="warning" title={t("nothing")} /> : null}
          {open ? (
            <Section icon={<ListChecks aria-hidden />} title={t("applyTitle")} description={t("applyBody")}>
              <MakeResume title={t("defaultTitle")} />
              <SubmitButton className="justify-self-start"><Check aria-hidden /> {t("apply")}</SubmitButton>
            </Section>
          ) : (
            <p className="flex flex-wrap gap-4 text-sm">
              <AppLink href="/facts" className="underline underline-offset-4">
                {facts("title")}
              </AppLink>
              <AppLink href="/resumes" className="underline underline-offset-4">
                {common("resumes")}
              </AppLink>
            </p>
          )}
        </ActionForm>
      )}
    </div>
  );
}
