import { LifeBuoy, Send } from "lucide-react";
import { Card } from "@resana/ui/card";
import { PageHeader } from "@resana/ui/page-header";
import { SectionTitle } from "@resana/ui/section-title";
import { getLocale, getTranslations } from "next-intl/server";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { AreaField, SelectField, TextField } from "@/components/form-field";
import { Section } from "@/components/parts";
import { Status } from "@/components/status";
import { call } from "@/lib/api/raw";
import { unwrap } from "@/lib/api/server";
import { formatter } from "@/lib/format";
import { askSupport } from "@/lib/mutations";
import { pageLocale, type PageProps, titled } from "@/lib/page";
import type { Ticket } from "@/lib/types";

export const generateMetadata = titled("support");

const CATEGORIES = ["resume", "page", "account", "other"] as const;

export default async function SupportPage({ params }: PageProps) {
  await pageLocale(params);
  const t = await getTranslations("support");
  const f = formatter(await getLocale());
  const tickets = unwrap(await call<Ticket[]>("GET", "/v1/support/tickets"));
  return (
    <>
      <PageHeader title={t("title")} description={t("description")} />
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Section icon={<LifeBuoy aria-hidden />} title={t("new")}>
          <ActionForm action={askSupport} reset success={t("sent")} className="grid gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField type="email" name="email" label={t("email")} autoComplete="email" ltr required />
              <SelectField name="category" label={t("category")} options={CATEGORIES.map((value) => ({ value, label: t(`categories.${value}`) }))} />
            </div>
            <TextField name="subject" label={t("subject")} maxLength={255} required />
            <AreaField name="message" label={t("message")} rows={6} maxLength={5000} required />
            <SubmitButton className="justify-self-start"><Send aria-hidden className="rtl:-scale-x-100" /> {t("send")}</SubmitButton>
          </ActionForm>
        </Section>
        <Card>
          <SectionTitle className="border-b border-line p-5 font-semibold sm:px-6">{t("mine")}</SectionTitle>
          {tickets.length ? (
            <ul className="divide-y divide-line">
              {tickets.map((ticket) => (
                <li key={ticket.id} className="grid gap-2 p-5 sm:px-6">
                  <div className="flex flex-wrap items-center gap-3">
                    <p className="min-w-0 flex-1 font-medium">
                      <bdi>{ticket.subject}</bdi>
                    </p>
                    <span className="text-sm text-muted">{f.date(ticket.created_at)}</span>
                    <Status value={ticket.status} />
                  </div>
                  <p dir="auto" className="whitespace-pre-line text-sm text-muted">
                    {ticket.message}
                  </p>
                  {ticket.answer ? (
                    <div className="rounded-control bg-surface-2 p-4 text-sm">
                      <p className="mb-1 font-medium">{t("answer")}</p>
                      <p dir="auto" className="whitespace-pre-line">
                        {ticket.answer}
                      </p>
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="p-5 text-sm text-muted sm:px-6">{t("none")}</p>
          )}
        </Card>
      </div>
    </>
  );
}
