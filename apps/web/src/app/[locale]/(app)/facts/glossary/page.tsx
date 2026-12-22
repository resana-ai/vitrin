import { Badge } from "@resana/ui/badge";
import { Card } from "@resana/ui/card";
import { EmptyState } from "@resana/ui/empty-state";
import { PageHeader } from "@resana/ui/page-header";
import { Languages, Plus, Trash2 } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { ActionButton, ActionForm, SubmitButton } from "@/components/action-form";
import { SelectField, TextField } from "@/components/form-field";
import { Section } from "@/components/parts";
import { ViewTabs } from "@/components/view-tabs";
import { call } from "@/lib/api/raw";
import { unwrap } from "@/lib/api/server";
import { BRAND_ID } from "@/lib/constants";
import { formatter } from "@/lib/format";
import { addTerm, deleteTerm } from "@/lib/mutations";
import { pageLocale, type PageProps, titled } from "@/lib/page";
import type { Term } from "@/lib/types";

export const generateMetadata = titled("glossary");

const KINDS = ["term", "company", "university", "title", "name"] as const;

export default async function GlossaryPage({ params }: PageProps) {
  await pageLocale(params);
  const t = await getTranslations("glossary");
  const facts = await getTranslations("facts");
  const common = await getTranslations("common");
  const f = formatter(await getLocale());
  const terms = unwrap(await call<Term[]>("GET", "/v1/glossary"));
  return (
    <>
      <PageHeader title={t("title")} description={t("description")} />
      <ViewTabs
        label={facts("title")}
        current="glossary"
        items={[
          { value: "confirmed", label: facts("views.confirmed"), href: "/facts" },
          { value: "pending", label: facts("views.pending"), href: "/facts?view=pending" },
          { value: "rejected", label: facts("views.rejected"), href: "/facts?view=rejected" },
          { value: "glossary", label: facts("views.glossary"), href: "/facts/glossary" },
        ]}
      />
      <div className="grid items-start gap-5 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <Section icon={<Languages aria-hidden />} title={t("add")}>
          <ActionForm action={addTerm} reset success={common("saved")} className="grid gap-4">
            <TextField name="fa" label={t("fa")} dir="rtl" lang="fa" maxLength={255} required />
            <TextField name="en" label={t("en")} ltr lang="en" maxLength={255} required />
            <SelectField name="kind" label={t("kind")} options={KINDS.map((value) => ({ value, label: t(`kinds.${value}`) }))} />
            <SubmitButton className="justify-self-start"><Plus aria-hidden /> {common("add")}</SubmitButton>
          </ActionForm>
        </Section>
        <Card>
          {terms.length ? (
            <ul className="divide-y divide-line">
              {terms.map((term) => (
                <li key={term.id} className="flex min-h-14 flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2 sm:px-6">
                  <span lang="fa" className="min-w-32 flex-1 font-medium">
                    {term.fa}
                  </span>
                  <span lang="en" dir="ltr" className="min-w-32 flex-1 text-start">
                    {term.en}
                  </span>
                  <span className="text-sm text-muted">{t.has(`kinds.${term.kind}`) ? t(`kinds.${term.kind}`) : null}</span>
                  {term.is_system ? (
                    <Badge>{t("shared")}</Badge>
                  ) : (
                    <ActionButton action={deleteTerm} fields={{ id: term.id }} variant="ghost" size="icon" aria-label={t("remove", { name: term.fa })} confirm={{ title: t("remove", { name: term.fa }), description: t("removeBody"), label: common("delete"), tone: "danger" }}>
                      <Trash2 aria-hidden />
                    </ActionButton>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState art="document" product={BRAND_ID} locale={f.locale} title={t("none")} description={t("noneBody")} />
          )}
        </Card>
      </div>
    </>
  );
}
