import { MessageSquareText, Sparkles } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { AreaField, SelectField } from "@/components/form-field";
import { Section } from "@/components/parts";
import { draftFromStory } from "@/lib/mutations";

/** The person tells their story. The draft made of it opens on its own page, and nothing is kept without a yes. */
export async function Story() {
  const t = await getTranslations("newResume");
  return (
    <Section icon={<MessageSquareText aria-hidden />} title={t("story")} description={t("storyBody")}>
      <ActionForm action={draftFromStory} className="grid gap-4">
        <AreaField name="user_story" label={t("storyLabel")} placeholder={t("storyPlaceholder")} rows={6} minLength={20} maxLength={20000} required />
        <div className="flex flex-wrap items-end gap-3">
          <SelectField
            name="language"
            label={t("language")}
            defaultValue={await getLocale()}
            options={[
              { value: "fa", label: t("fa") },
              { value: "en", label: t("en") },
            ]}
          />
          <SubmitButton><Sparkles aria-hidden /> {t("draft")}</SubmitButton>
        </div>
      </ActionForm>
    </Section>
  );
}
