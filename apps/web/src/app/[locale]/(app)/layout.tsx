import { LoadingScreen } from "@resana/ui/loading";
import { redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { type ReactNode, Suspense } from "react";
import { PersonShell } from "@/components/frame";
import { getMe } from "@/lib/session";

async function SignedIn({ children }: { children: ReactNode }) {
  const me = await getMe();
  if (!me) redirect("/api/auth/refresh");
  return <PersonShell me={me}>{children}</PersonShell>;
}

export default async function AppLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("common");
  return (
    <Suspense fallback={<LoadingScreen label={t("loading")} />}>
      <SignedIn>{children}</SignedIn>
    </Suspense>
  );
}
