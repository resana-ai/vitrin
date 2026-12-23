import { Badge } from "@resana/ui/badge";
import { Card } from "@resana/ui/card";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { cache, type ReactNode } from "react";
import { PublicHeader } from "@/components/frame";
import { call } from "@/lib/api/raw";
import { optional } from "@/lib/api/server";
import { formatter } from "@/lib/format";
import { pageLocale } from "@/lib/page";
import { isPersian } from "@/lib/resume";
import type { PublicPage } from "@/lib/types";
import { Contact, ReportPage, Visit } from "./visitor";

type Props = { params: Promise<{ locale: string; username: string }> };

const load = cache(async (username: string, lang: string) =>
  /^[a-z0-9-]{3,30}$/i.test(username)
    ? optional(await call<PublicPage>("GET", `/v1/public/pages/${username}`, { anonymous: true, query: { lang } }))
    : undefined,
);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, username } = await params;
  const page = await load(username, locale);
  const t = await getTranslations({ locale, namespace: "public" });
  if (!page) return { title: t("gone"), robots: { index: false, follow: false } };
  const { full_name, headline, summary } = page.profile;
  return {
    title: full_name || page.username,
    description: headline || summary.slice(0, 160) || undefined,
    robots: page.indexable ? undefined : { index: false, follow: false },
    alternates: { languages: { fa: `/p/${username}`, en: `/en/p/${username}` } },
  };
}

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-line py-6">
      <h2 className="mb-4 text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function Lines({ items }: { items: string[] }) {
  return items.length ? (
    <ul className="mt-2 list-disc space-y-1 ps-5 text-muted">
      {items.map((line, i) => (
        <li key={i} dir="auto">
          {line}
        </li>
      ))}
    </ul>
  ) : null;
}

async function Profile({ params }: Props) {
  const { locale, username } = await params;
  const t = await getTranslations("public");
  const badges = await getTranslations("badges");
  const f = formatter(locale);
  const page = await load(username, locale);
  if (!page) {
    return (
      <Card className="mx-auto my-20 max-w-lg p-8 text-center">
        <h1 className="text-xl font-semibold">{t("gone")}</h1>
        <p className="mt-2 text-muted">{t("goneBody")}</p>
      </Card>
    );
  }
  const { profile } = page;
  // a Persian résumé on the English address still reads from right to left
  const rtl = isPersian([profile.full_name, profile.headline, profile.summary].join(" "));
  const comma = rtl ? "، " : ", ";
  const dates = (item: { start_date: string; end_date: string }, open = false) => {
    const [from, to] = [f.month(item.start_date), f.month(item.end_date)];
    return from || to ? `${from}${from ? " – " : ""}${to || (open ? t("now") : "")}` : "";
  };
  return (
    <div data-theme={page.theme === "day" ? "light" : "dark"} data-product="vitrin" data-page-theme={page.theme} className="my-6 rounded-card border border-line bg-bg text-fg">
      <Visit username={page.username} />
      <div className="mx-auto max-w-3xl p-6 sm:p-10">
        <div dir={rtl ? "rtl" : "ltr"}>
        <h1 className="text-3xl font-bold sm:text-4xl">{profile.full_name || page.username}</h1>
        {profile.headline ? <p className="mt-2 text-lg text-muted">{profile.headline}</p> : null}
        {profile.city ? <p className="mt-1 text-sm text-muted">{profile.city}</p> : null}
        {profile.summary ? <p className="my-6 whitespace-pre-line leading-8">{profile.summary}</p> : <div className="h-6" />}
        {page.badges.length ? (
          <ul className="mb-6 flex flex-wrap gap-2">
            {page.badges.map((badge) => (
              <li key={`${badge.source}:${badge.url ?? badge.kind}`}>
                {badge.url ? (
                  <a href={badge.url} target="_blank" rel="noreferrer" className="inline-block underline-offset-4 hover:underline">
                    <Badge tone="product">{badges.has(`kinds.${badge.source}`) ? badges(`kinds.${badge.source}`) : badge.kind}</Badge>
                  </a>
                ) : (
                  <Badge tone="product">{badges.has(`kinds.${badge.source}`) ? badges(`kinds.${badge.source}`) : badge.kind}</Badge>
                )}
              </li>
            ))}
          </ul>
        ) : null}
        {profile.experience.length ? (
          <Part title={t("experience")}>
            <div className="grid gap-6">
              {profile.experience.map((item, i) => (
                <div key={i}>
                  <div className="flex flex-wrap justify-between gap-x-4">
                    <h3 className="font-medium">{[item.position, item.company].filter(Boolean).join(comma)}</h3>
                    <p className="text-sm text-muted">{dates(item, true)}</p>
                  </div>
                  <Lines items={item.highlights} />
                </div>
              ))}
            </div>
          </Part>
        ) : null}
        {profile.projects.length ? (
          <Part title={t("projects")}>
            <div className="grid gap-6">
              {profile.projects.map((item, i) => (
                <div key={i}>
                  <h3 className="font-medium">{item.name}</h3>
                  {item.description ? <p className="mt-1 text-muted">{item.description}</p> : null}
                  <Lines items={item.highlights} />
                </div>
              ))}
            </div>
          </Part>
        ) : null}
        {profile.education.length ? (
          <Part title={t("education")}>
            <div className="grid gap-4">
              {profile.education.map((item, i) => (
                <div key={i} className="flex flex-wrap justify-between gap-x-4">
                  <h3 className="font-medium">{[[item.degree, item.field_of_study].filter(Boolean).join(" "), item.institution].filter(Boolean).join(comma)}</h3>
                  <p className="text-sm text-muted">{dates(item)}</p>
                </div>
              ))}
            </div>
          </Part>
        ) : null}
        {profile.certificates.length ? (
          <Part title={t("certificates")}>
            <ul className="grid gap-2">
              {profile.certificates.map((item, i) => (
                <li key={i}>{[item.name, item.issuer].filter(Boolean).join(comma)}</li>
              ))}
            </ul>
          </Part>
        ) : null}
        {profile.skills.length ? (
          <Part title={t("skills")}>
            <ul className="flex flex-wrap gap-2">
              {profile.skills.map((skill) => (
                <li key={skill}>
                  <Badge>
                    <bdi>{skill}</bdi>
                  </Badge>
                </li>
              ))}
            </ul>
          </Part>
        ) : null}
        </div>
        {page.contact_enabled ? (
          <Part title={t("contact")}>
            <Contact username={page.username} />
          </Part>
        ) : null}
        <div className="border-t border-line pt-4">
          <ReportPage username={page.username} />
        </div>
      </div>
    </div>
  );
}

export default async function PublicProfile({ params }: Props) {
  await pageLocale(params);
  const { username } = await params;
  return (
    <div className="mx-auto max-w-5xl px-5 pb-16">
      <PublicHeader path={`/p/${encodeURIComponent(username)}`} />
      <main id="main">
        <Profile params={params} />
      </main>
    </div>
  );
}
