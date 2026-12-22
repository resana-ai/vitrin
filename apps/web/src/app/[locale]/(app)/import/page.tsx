import { FileUp } from "lucide-react";
import { Card } from "@resana/ui/card";
import { PageHeader } from "@resana/ui/page-header";
import { SectionTitle } from "@resana/ui/section-title";
import { getLocale, getTranslations } from "next-intl/server";
import { AppLink } from "@/components/app-link";
import { HistoryFinder } from "@/components/history-finder";
import { Pager, param } from "@/components/pager";
import { Section } from "@/components/parts";
import { ProductFigure } from "@/components/product-figure";
import { Status } from "@/components/status";
import { call } from "@/lib/api/raw";
import { unwrap } from "@/lib/api/server";
import { formatter } from "@/lib/format";
import { historyWindow } from "@/lib/history-window";
import { pageLocale, type PageProps, titled } from "@/lib/page";
import type { Import } from "@/lib/types";
import { PlatformIcon } from "@resana/ui/platform-icon";
import { Upload } from "./upload";

export const generateMetadata = titled("imports");

export default async function ImportPage({ params, searchParams }: PageProps) {
  await pageLocale(params);
  const t = await getTranslations("imports");
  const f = formatter(await getLocale());
  const sp = await searchParams;
  const page = historyWindow(param(sp, "cursor"));
  const { items: imports, next } = page.read(unwrap(await call<Import[]>("GET", "/v1/imports", { query: page.query })));
  return (
    <>
      <div className="workspace-intro section-intro">
        <PageHeader title={t("title")} description={t("description")} />
        <ProductFigure panel scene="facts" />
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <Section icon={<FileUp aria-hidden />} title={t("newTitle")}>
          <Upload
            logos={{ linkedin_export: <PlatformIcon name="linkedin" size={20} />, github: <PlatformIcon name="github" size={20} /> }}
          />
        </Section>
        <Card>
          <SectionTitle className="border-b border-line p-5 font-semibold sm:px-6">{t("earlier")}</SectionTitle>
          <HistoryFinder kind="import" fa={f.locale === "fa"} />
          {imports.length ? (
            <ul className="divide-y divide-line">
              {imports.map((item) => (
                <li key={item.id} id={`record-${item.id}`} className="scroll-mt-24 target:ring-2 target:ring-inset target:ring-current">
                  <AppLink href={`/import/${item.id}`} className="flex flex-wrap items-center gap-3 p-4 hover:bg-surface-2 sm:px-6">
                    <span className="flex-1 font-medium">{t(`kinds.${item.kind}`)}</span>
                    <span className="text-sm text-muted">{f.dateTime(item.created_at)}</span>
                    <Status value={item.status === "scanning" && item.error === "document_service_unavailable" ? "readerUnavailable" : item.status} />
                  </AppLink>
                </li>
              ))}
            </ul>
          ) : (
            <p className="p-5 text-sm text-muted sm:px-6">{t("none")}</p>
          )}
          <Pager path="/import" params={sp} next={next} />
        </Card>
      </div>
    </>
  );
}
