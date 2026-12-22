import { Button } from "@resana/ui/button";
import { PageHeader } from "@resana/ui/page-header";
import { Progress } from "@resana/ui/progress";
import { Building2, Download, Gauge, Save, Trash2 } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { ActionButton, ActionForm, SubmitButton } from "@/components/action-form";
import { SelectField } from "@/components/form-field";
import { Section } from "@/components/parts";
import { call } from "@/lib/api/raw";
import { unwrap } from "@/lib/api/server";
import { formatter } from "@/lib/format";
import { chooseWorkspace, deleteMyData } from "@/lib/mutations";
import { pageLocale, type PageProps, titled } from "@/lib/page";
import { getMe } from "@/lib/session";
import type { Entitlements } from "@/lib/types";

export const generateMetadata = titled("account");

export default async function AccountPage({ params }: PageProps) {
  await pageLocale(params);
  const t = await getTranslations("account");
  const common = await getTranslations("common");
  const f = formatter(await getLocale());
  const [me, plan] = await Promise.all([getMe(), call<Entitlements>("GET", "/v1/me/entitlements").then(unwrap)]);
  const limit = plan.limits.tailorings_per_month;
  const used = plan.usage.tailorings_per_month;
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={t("title")} description={t("description")} />
      <div className="grid gap-5">
        <Section icon={<Gauge aria-hidden />} title={t("usage")} description={plan.org_id ? t("orgPlan") : t("freePlan")}>
          {limit ? (
            <Progress label={t("tailorings")} value={Math.min(100, (used / limit) * 100)} valueText={t("usedOf", { used, limit })} />
          ) : (
            <p className="text-sm">{t("unlimited", { used: f.number(used) })}</p>
          )}
        </Section>
        {me?.orgs.length ? (
          <Section icon={<Building2 aria-hidden />} title={t("workspace")} description={t("workspaceBody")}>
            <ActionForm action={chooseWorkspace} success={common("saved")} className="flex flex-wrap items-end gap-3">
              <SelectField
                key={me.org_id ?? "own"}
                name="org_id"
                label={t("workspace")}
                defaultValue={me.org_id ?? ""}
                options={[{ value: "", label: t("own") }, ...me.orgs.map((org) => ({ value: org.id, label: org.name }))]}
                className="min-w-56 flex-1"
              />
              <SubmitButton variant="outline"><Save aria-hidden /> {common("save")}</SubmitButton>
            </ActionForm>
          </Section>
        ) : null}
        <Section icon={<Download aria-hidden />} title={t("export")} description={t("exportBody")}>
          <Button asChild variant="outline" className="justify-self-start">
            {/* a download from the route handler, not a page */}
            <a href="/api/export" download>
              <Download aria-hidden /> {t("export")}
            </a>
          </Button>
        </Section>
        <Section icon={<Trash2 aria-hidden />} title={t("delete")} description={t("deleteBody")}>
          <ActionButton
            action={deleteMyData}
            variant="danger"
            className="justify-self-start"
            success={t("deleteDone")}
            confirm={{ title: t("delete"), description: t("deleteBody"), label: t("delete"), tone: "danger" }}
          >
            <Trash2 aria-hidden /> {t("delete")}
          </ActionButton>
        </Section>
      </div>
    </div>
  );
}
