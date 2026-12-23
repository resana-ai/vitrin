import { LoadingScreen } from "@resana/ui/loading";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { type ReactNode, Suspense } from "react";

/** Published pages and shared résumés: read by people without an account, at addresses known only when asked for. */
export default async function PublicLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("common");
  return <Suspense fallback={<LoadingScreen label={t("loading")} />}>{children}</Suspense>;
}
