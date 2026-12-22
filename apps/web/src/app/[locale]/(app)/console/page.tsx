import { Ban, Check, Send } from "lucide-react";
import { Card } from "@resana/ui/card";
import { PageHeader } from "@resana/ui/page-header";
import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { ActionButton, ActionForm, SubmitButton } from "@/components/action-form";
import { AreaField } from "@/components/form-field";
import { param } from "@/components/pager";
import { Disclosure } from "@/components/parts";
import { Status } from "@/components/status";
import { ViewTabs } from "@/components/view-tabs";
import { call } from "@/lib/api/raw";
import { unwrap } from "@/lib/api/server";
import { env } from "@/lib/env";
import { formatter } from "@/lib/format";
import { answerTicket, closeReport, restorePage, suspendPage } from "@/lib/mutations";
import { pageLocale, type PageProps, titled } from "@/lib/page";
import { getMe } from "@/lib/session";
import type { Report, Ticket } from "@/lib/types";

export const generateMetadata = titled("console");

const VIEWS = ["open", "answered", "reports", "suspended"] as const;
type Suspended = { id: string; username: string; reason: string | null; updated_at: string };

export default async function ConsolePage({ params, searchParams }: PageProps) {
  await pageLocale(params);
  if (!(await getMe())?.is_staff) notFound();
  const t = await getTranslations("console");
  const support = await getTranslations("support");
  const pub = await getTranslations("public");
  const f = formatter(await getLocale());
  const asked = param(await searchParams, "view");
  const view = VIEWS.find((value) => value === asked) ?? "open";
  const address = (username: string) => `${env().APP_URL}/p/${username}`;
  const tickets = view === "open" || view === "answered" ? unwrap(await call<Ticket[]>("GET", "/v1/ops/tickets", { query: { state: view } })) : [];
  const reports = view === "reports" ? unwrap(await call<Report[]>("GET", "/v1/ops/reports")) : [];
  const suspended = view === "suspended" ? unwrap(await call<Suspended[]>("GET", "/v1/ops/pages")) : [];
  const empty = !tickets.length && !reports.length && !suspended.length;
  return (
    <>
      <PageHeader title={t("title")} description={t("description")} />
      <ViewTabs label={t("title")} current={view} items={VIEWS.map((value) => ({ value, label: t(`views.${value}`), href: value === "open" ? "/console" : `/console?view=${value}` }))} />
      {empty ? <Card className="p-6 text-sm text-muted">{t("empty")}</Card> : null}
      <div className="grid gap-5">
        {tickets.map((ticket) => (
          <Card key={ticket.id} className="grid gap-3 p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="min-w-0 flex-1 font-semibold">
                <bdi>{ticket.subject}</bdi>
              </h2>
              <span className="text-sm text-muted">{support.has(`categories.${ticket.category}`) ? support(`categories.${ticket.category}`) : null}</span>
              <span className="text-sm text-muted">{f.dateTime(ticket.created_at)}</span>
              <Status value={ticket.status} />
            </div>
            <bdi dir="ltr" className="text-sm text-muted">
              {ticket.email}
            </bdi>
            <p dir="auto" className="whitespace-pre-line text-sm">
              {ticket.message}
            </p>
            {ticket.status === "open" ? (
              <ActionForm action={answerTicket} success={t("answered")} className="grid gap-3">
                <input type="hidden" name="id" value={ticket.id} />
                <AreaField name="answer" label={support("answer")} rows={3} maxLength={5000} required />
                <SubmitButton className="justify-self-start"><Send aria-hidden className="rtl:-scale-x-100" /> {t("answer")}</SubmitButton>
              </ActionForm>
            ) : (
              <p dir="auto" className="whitespace-pre-line rounded-control bg-surface-2 p-4 text-sm">
                {ticket.answer}
              </p>
            )}
          </Card>
        ))}
        {reports.map((report) => (
          <Card key={report.id} className="grid gap-3 p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="min-w-0 flex-1 font-semibold">{pub.has(`reasons.${report.reason}`) ? pub(`reasons.${report.reason}`) : report.reason}</h2>
              <a dir="ltr" href={address(report.username)} target="_blank" rel="noreferrer" className="text-sm underline underline-offset-4">
                /p/{report.username}
              </a>
              <span className="text-sm text-muted">{f.dateTime(report.created_at)}</span>
              <Status value={report.page_status} />
            </div>
            {report.details ? (
              <p dir="auto" className="whitespace-pre-line text-sm">
                {report.details}
              </p>
            ) : null}
            <ActionButton action={closeReport} fields={{ id: report.id }} variant="outline" className="justify-self-start" success={t("closed")}>
              <Check aria-hidden /> {t("close")}
            </ActionButton>
            {report.page_status === "suspended" ? null : (
              <Disclosure icon={<Ban aria-hidden />} title={t("suspend")} description={t("suspendBody")}>
                <ActionForm action={suspendPage} success={t("suspended")} className="grid gap-3">
                  <input type="hidden" name="page_id" value={report.page_id} />
                  <AreaField name="reason" label={t("reason")} rows={2} minLength={3} maxLength={500} required />
                  <SubmitButton variant="danger" className="justify-self-start">
                    <Ban aria-hidden /> {t("suspend")}
                  </SubmitButton>
                </ActionForm>
              </Disclosure>
            )}
          </Card>
        ))}
        {suspended.map((page) => (
          <Card key={page.id} className="flex flex-wrap items-center gap-3 p-5 sm:p-6">
            <div className="min-w-0 flex-1">
              <p dir="ltr" className="font-semibold rtl:text-right">
                /p/{page.username}
              </p>
              <p dir="auto" className="text-sm text-muted">
                {page.reason}
              </p>
            </div>
            <ActionButton action={restorePage} fields={{ page_id: page.id }} variant="outline" success={t("restored")} confirm={{ title: t("restore"), description: t("restoreBody"), label: t("restore") }}>
              {t("restore")}
            </ActionButton>
          </Card>
        ))}
      </div>
    </>
  );
}
