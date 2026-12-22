import { Button } from "@resana/ui/button";
import { ArrowLeft, EyeOff, Languages, ListChecks, MousePointerClick } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { AppLink } from "@/components/app-link";
import { PublicHeader } from "@/components/frame";
import GuideArt from "@/components/guide-art";
import { ProductFigure } from "@/components/product-figure";
import { ProductGuide } from "@/components/product-guide";
import { SignInNotice } from "@/components/sign-in-notice";
import type { Search } from "@/lib/page";
import { Signed } from "@/components/signs";

/** Public landing: what Vitrin is for, what it does with a person's words, and the ways in. */
export default async function Home({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<Search> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("home");
  const points = [
    { Icon: ListChecks, title: t("p1Title"), body: t("p1Body") },
    { Icon: Languages, title: t("p2Title"), body: t("p2Body") },
    { Icon: MousePointerClick, title: t("p3Title"), body: t("p3Body") },
    { Icon: EyeOff, title: t("p4Title"), body: t("p4Body") },
  ];
  return (
    <main id="main" className="mx-auto min-h-dvh max-w-6xl px-5 pb-10">
      <PublicHeader />
      <Suspense>
        <SignInNotice searchParams={searchParams} fa={locale === "fa"} />
      </Suspense>
      <section className="product-hero">
        <div className="product-copy">
          <h1 className="tracking-display text-balance text-4xl font-bold sm:text-5xl">{t("headline")}</h1>
          <p className="max-w-prose text-pretty text-lg text-muted">{t("subtitle")}</p>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg">
              <AppLink href="/resumes/new">
                {t("start")}
                <ArrowLeft aria-hidden className="ltr:rotate-180" />
              </AppLink>
            </Button>
            <Button asChild size="lg" variant="outline">
              <AppLink href="/import">
                <Signed>{t("import")}</Signed>
              </AppLink>
            </Button>
          </div>
        </div>
        <ProductFigure />
      </section>
      <ProductGuide fa={locale === "fa"} />
      <ul className="grid w-full gap-6 border-t border-line pt-8 sm:grid-cols-2 lg:grid-cols-4">
        {points.map(({ Icon, title, body }) => (
          <li key={title} className="grid content-start gap-3">
            <Icon aria-hidden className="text-product-fg" />
            <div>
              <h2 className="font-semibold">{title}</h2>
              <p className="mt-1 text-sm text-muted">{body}</p>
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-10 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
        <AppLink href="/scoring" className="underline underline-offset-4 hover:text-fg">
          {t("scoring")}
        </AppLink>
        <AppLink href="/privacy" className="underline underline-offset-4 hover:text-fg">
          {t("privacy")}
        </AppLink>
      </p>
      <GuideArt locale={locale === "fa" ? "fa" : "en"} />
    </main>
  );
}
