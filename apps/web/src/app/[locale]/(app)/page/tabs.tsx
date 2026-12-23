import { BadgeCheck, Globe, Mail } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { ViewTabs } from "@/components/view-tabs";

export async function PageTabs({ current }: { current: "page" | "messages" | "badges" }) {
  const t = await getTranslations("page");
  return (
    <ViewTabs
      label={t("title")}
      current={current}
      items={[
        { value: "page", label: t("tabs.page"), href: "/page", icon: <Globe aria-hidden /> },
        { value: "messages", label: t("tabs.messages"), href: "/page/messages", icon: <Mail aria-hidden /> },
        { value: "badges", label: t("tabs.badges"), href: "/page/badges", icon: <BadgeCheck aria-hidden /> },
      ]}
    />
  );
}
