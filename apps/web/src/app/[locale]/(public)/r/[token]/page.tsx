import { Alert } from "@resana/ui/alert";
import { Button } from "@resana/ui/button";
import { Card } from "@resana/ui/card";
import { Download } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PublicHeader } from "@/components/frame";
import { PagesView } from "@/components/pages-view";
import { ResumeView } from "@/components/resume-view";
import { call } from "@/lib/api/raw";
import type { Pages } from "@/lib/design";
import { formatter } from "@/lib/format";
import { pageLocale } from "@/lib/page";
import { isShareToken, sharePass } from "@/lib/share-pass";
import type { SharedResume } from "@/lib/types";
import { DocumentView } from "./document-view";
import { Comment, Unlock } from "./reader";

type Props = { params: Promise<{ locale: string; token: string }> };

/** The name stands in a messenger's preview only when the owner allowed it; asking for it is not a view. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, token } = await params;
  const t = await getTranslations({ locale, namespace: "shared" });
  const card = isShareToken(token)
    ? (await call<{ name?: string; headline?: string }>("GET", `/v1/public/share/${token}/card`, { anonymous: true, query: { lang: locale } })).data
    : undefined;
  const title = card?.name ? t("cardTitle", { name: card.name }) : t("title");
  const description = card?.headline || undefined;
  return { title, description, openGraph: { title, description, type: "profile" }, robots: { index: false, follow: false }, referrer: "no-referrer" };
}

async function Shared({ params }: Props) {
  const { locale, token } = await params;
  const t = await getTranslations("shared");
  const f = formatter(locale);
  const lang = f.locale === "en" ? "en" : "fa";
  const ask = isShareToken(token) ? { anonymous: true, headers: await sharePass(token), query: { lang } } : undefined;
  const shared = ask ? await call<SharedResume>("GET", `/v1/public/share/${token}`, ask) : undefined;
  if (shared && !shared.data && shared.response.status >= 500) throw new Error("The shared résumé could not be read");
  const locked = shared?.response.status === 401;
  const pages = shared?.data && ask ? (await call<Pages>("GET", `/v1/public/share/${token}/pages`, { ...ask, seconds: 60 })).data : undefined;
  return (
    <>
      <PublicHeader path={`/r/${encodeURIComponent(token)}`} />
      <main id="main">
        {shared?.data ? (
          <>
            <div className="my-6 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-xl font-semibold">{t("title")}</h1>
                <p className="text-sm text-muted">{t("until", { date: f.dateTime(shared.data.expires_at) })}</p>
              </div>
              {shared.data.allow_download ? (
                <Button asChild>
                  <a href={`/api/share/${token}/download?lang=${lang}`} download>
                    <Download aria-hidden /> {t("download")}
                  </a>
                </Button>
              ) : null}
            </div>
            {pages ? (
              <DocumentView
                paper={<PagesView pages={pages} lang={lang} />}
                reader={<ResumeView content={shared.data.content} lang={lang} reader />}
              />
            ) : (
              <div className="grid gap-4">
                <Alert title={t("plain")} />
                <ResumeView content={shared.data.content} lang={lang} reader />
              </div>
            )}
            {shared.data.allow_comments ? <Comment token={token} lang={lang} lines={shared.data.lines} /> : null}
          </>
        ) : locked ? (
          <Card className="mx-auto my-20 max-w-md p-8">
            <h1 className="text-xl font-semibold">{t("locked")}</h1>
            <p className="mb-6 mt-2 text-muted">{t("lockedBody")}</p>
            <Unlock token={token} />
          </Card>
        ) : (
          <Card className="mx-auto my-20 max-w-lg p-8 text-center">
            <h1 className="text-xl font-semibold">{t("closed")}</h1>
            <p className="mt-2 text-muted">{t("closedBody")}</p>
          </Card>
        )}
      </main>
    </>
  );
}

export default async function SharedPage({ params }: Props) {
  await pageLocale(params);
  return (
    <div className="mx-auto max-w-4xl px-5 pb-16">
      <Shared params={params} />
    </div>
  );
}
