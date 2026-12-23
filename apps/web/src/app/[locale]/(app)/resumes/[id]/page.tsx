import { Badge } from "@resana/ui/badge";
import { Button } from "@resana/ui/button";
import { PageHeader } from "@resana/ui/page-header";
import { FileDown, GitCompareArrows, History, ScanSearch, Share2 } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AppLink } from "@/components/app-link";
import { NextSteps } from "@/components/next-steps";
import { param } from "@/components/pager";
import { call } from "@/lib/api/raw";
import { unwrap } from "@/lib/api/server";
import { pageLocale, recordId, type RecordProps } from "@/lib/page";
import type { ResumeDetail } from "@/lib/types";
import { Editor } from "./editor";
import { Rename } from "./rename";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: (await getTranslations({ locale, namespace: "editor" }))("title") };
}

export default async function ResumePage({ params, searchParams }: RecordProps) {
  await pageLocale(params);
  const id = await recordId(params);
  const lang = param(await searchParams, "lang");
  const t = await getTranslations("editor");
  const resumes = await getTranslations("resumes");
  const resume = unwrap(await call<ResumeDetail>("GET", `/v1/resumes/${id}`));
  return (
    <>
      <PageHeader
        className="[&>div:last-child]:flex-wrap sm:[&>div:last-child>div:first-child]:basis-80 sm:[&>div:last-child>div:first-child]:grow [&>div:last-child>div:last-child]:max-w-full"
        title={<bdi className="[overflow-wrap:anywhere]">{resume.title}</bdi>}
        meta={
          <>
            {resume.kind === "variant" ? <Badge>{resumes("variant")}</Badge> : null}
            <Rename id={id} title={resume.title} />
          </>
        }
        actions={
          <>
            <Button asChild variant="ghost">
              <AppLink href={`/resumes/${id}/versions`}>
                <History aria-hidden /> {t("versions")}
              </AppLink>
            </Button>
            {resume.kind === "master" ? (
              <Button asChild variant="ghost">
                <AppLink href={`/tailor?resume=${id}`}>
                  <ScanSearch aria-hidden /> {t("tailor")}
                </AppLink>
              </Button>
            ) : null}
            {resume.kind === "variant" && resume.parent_id ? (
              <Button asChild variant="ghost">
                <AppLink href={`/resumes/${id}/base`}>
                  <GitCompareArrows aria-hidden /> {t("base")}
                </AppLink>
              </Button>
            ) : null}
            <Button asChild variant="outline">
              <AppLink href={`/shares?resume=${id}`}>
                <Share2 aria-hidden /> {t("share")}
              </AppLink>
            </Button>
            <Button asChild>
              <AppLink href={`/exports?resume=${id}`}>
                <FileDown aria-hidden /> {t("file")}
              </AppLink>
            </Button>
          </>
        }
      />
      <NextSteps resume={id} />
      <Editor key={id} id={id} revision={resume.version} content={resume.current_version.content} start={lang === "en" || lang === "fa" ? lang : undefined} />
    </>
  );
}
