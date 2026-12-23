import { FilePlus2, FileUp, Plus } from "lucide-react";
import { Button } from "@resana/ui/button";
import { PageHeader } from "@resana/ui/page-header";
import { getTranslations } from "next-intl/server";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { AppLink } from "@/components/app-link";
import { TextField } from "@/components/form-field";
import { Section } from "@/components/parts";
import { Working } from "@/components/working";
import { createResume } from "@/lib/mutations";
import { pageLocale, type PageProps, titled } from "@/lib/page";
import { Story } from "./story";

export const generateMetadata = titled("newResume");

export default async function NewResume({ params }: PageProps) {
  await pageLocale(params);
  const t = await getTranslations("newResume");
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title={t("title")} description={t("description")} />
      <Working kinds={["story"]} />
      <div className="grid gap-5 md:grid-cols-2">
        <Section icon={<FilePlus2 aria-hidden />} title={t("blank")} description={t("blankBody")}>
          <ActionForm action={createResume} className="grid gap-4">
            <TextField name="title" label={t("name")} placeholder={t("namePlaceholder")} maxLength={255} required />
            <SubmitButton className="justify-self-start"><Plus aria-hidden /> {t("make")}</SubmitButton>
          </ActionForm>
        </Section>
        <Section icon={<FileUp aria-hidden />} title={t("file")} description={t("fileBody")}>
          <Button asChild variant="outline" className="justify-self-start">
            <AppLink href="/import"><FileUp aria-hidden /> {t("fileAction")}</AppLink>
          </Button>
        </Section>
        <div className="md:col-span-2">
          <Story />
        </div>
      </div>
    </div>
  );
}
