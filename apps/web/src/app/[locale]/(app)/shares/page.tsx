import { Alert } from "@resana/ui/alert";
import { Badge } from "@resana/ui/badge";
import { Button } from "@resana/ui/button";
import { Card } from "@resana/ui/card";
import { CopyButton } from "@resana/ui/copy-button";
import { HistoryFinder } from "@/components/history-finder";
import { PageHeader } from "@resana/ui/page-header";
import { SectionTitle } from "@resana/ui/section-title";
import { Link2, LockKeyhole, Mail, MessageSquareText, Plus, SlidersHorizontal } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { ActionButton } from "@/components/action-form";
import { AppLink } from "@/components/app-link";
import { historyWindow } from "@/lib/history-window";
import { Pager, param } from "@/components/pager";
import { Disclosure, Section } from "@/components/parts";
import { ProductFigure } from "@/components/product-figure";
import { Status } from "@/components/status";
import { ViewTabs } from "@/components/view-tabs";
import { call } from "@/lib/api/raw";
import { unwrap } from "@/lib/api/server";
import { formatter } from "@/lib/format";
import { acceptComment, closeComment, revokeLink } from "@/lib/mutations";
import { resumeChoices, resumeTitles } from "@/lib/resumes";
import { pageLocale, type PageProps, rightNow, titled } from "@/lib/page";
import type { Sending, ShareComment, ShareLink } from "@/lib/types";
import { MailForm } from "./mail-form";
import { LinkSettings, ShareForm } from "./share-form";

export const generateMetadata = titled("shares");

const VIEWS = ["links", "mail", "comments"] as const;
const TAB_ICONS = { links: <Link2 aria-hidden />, mail: <Mail aria-hidden />, comments: <MessageSquareText aria-hidden /> };

async function Links({ params, links, next }: { params: Awaited<PageProps["searchParams"]>; links: ShareLink[]; next: string | null }) {
  const t = await getTranslations("shares");
  const f = formatter(await getLocale());
  const names = await resumeTitles(links.map((link) => link.resume_id));
  const now = rightNow();
  const state = (link: ShareLink) => (link.revoked_at ? "revoked" : Date.parse(link.expires_at) <= now ? "expired" : "active");
  return (
    <Card>
      <HistoryFinder kind="shares" fa={f.locale === "fa"} />
      <SectionTitle className="border-b border-line p-5 font-semibold sm:px-6">{t("mine")}</SectionTitle>
      {links.length ? (
        <ul className="divide-y divide-line">
          {links.map((link) => {
            const status = state(link);
            return (
              <li key={link.id} id={`record-${link.id}`} className="scroll-mt-24 target:ring-2 target:ring-inset target:ring-current grid gap-3 px-5 py-4 sm:px-6">
                <div className="flex flex-wrap items-center gap-3">
                  <p className="min-w-0 flex-1 font-medium">
                    <bdi>{link.purpose ?? names.get(link.resume_id) ?? t("deletedResume")}</bdi>
                  </p>
                  {link.by_mail ? <Badge>{t("byMail")}</Badge> : null}
                  {link.locked ? (
                    <Badge>
                      <LockKeyhole aria-hidden className="size-3.5" /> {t("locked")}
                    </Badge>
                  ) : null}
                  <Status value={status} />
                </div>
                <p className="text-sm text-muted">
                  {[
                    link.purpose ? names.get(link.resume_id) : "",
                    link.mode === "latest" ? t("latest") : t("fixedNo", { n: link.version_no ?? 0 }),
                    t("views", { n: link.view_count }),
                    link.last_viewed_at ? t("lastSeen", { date: f.dateTime(link.last_viewed_at) }) : "",
                    link.allow_download || link.download_count ? t("downloads", { n: link.download_count }) : "",
                    status === "active" ? t("until", { date: f.dateTime(link.expires_at) }) : "",
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                {status === "active" ? (
                  <>
                    {link.url ? (
                      <div className="flex flex-wrap items-center gap-3">
                        <bdi dir="ltr" className="text-sm [overflow-wrap:anywhere]">
                          {link.url}
                        </bdi>
                        <CopyButton text={link.url} label={t("copy")} />
                      </div>
                    ) : null}
                    <Disclosure icon={<SlidersHorizontal aria-hidden />} title={t("settings")}>
                      <LinkSettings link={link} />
                    </Disclosure>
                    <ActionButton
                      action={revokeLink}
                      fields={{ id: link.id }}
                      size="sm"
                      variant="outline"
                      className="justify-self-start"
                      success={t("revoked")}
                      confirm={{ title: t("revoke"), description: t("revokeBody"), label: t("revoke"), tone: "danger" }}
                    >
                      {t("revoke")}
                    </ActionButton>
                  </>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="p-5 text-sm text-muted sm:px-6">{t("none")}</p>
      )}
      <Pager path="/shares" params={params} next={next} />
    </Card>
  );
}

async function Mails() {
  const t = await getTranslations("mail");
  const f = formatter(await getLocale());
  const sent = unwrap(await call<Sending[]>("GET", "/v1/sendings"));
  const names = await resumeTitles(sent.map((mail) => mail.resume_id));
  return (
    <Card>
      <SectionTitle className="border-b border-line p-5 font-semibold sm:px-6">{t("mine")}</SectionTitle>
      {sent.length ? (
        <ul className="divide-y divide-line">
          {sent.map((mail) => (
            <li key={mail.id} className="grid gap-1 px-5 py-4 sm:px-6">
              <div className="flex flex-wrap items-center gap-3">
                <p dir="auto" className="min-w-0 flex-1 font-medium [overflow-wrap:anywhere]">
                  {mail.subject}
                </p>
                <Badge tone={["bounced", "failed", "suppressed"].includes(mail.status) ? "danger" : "neutral"}>{t.has(`states.${mail.status}`) ? t(`states.${mail.status}`) : mail.status}</Badge>
              </div>
              <p className="text-sm text-muted">
                <bdi dir="ltr">{mail.to}</bdi> · <bdi>{names.get(mail.resume_id) ?? t("deletedResume")}</bdi> · {t("version", { n: mail.version_no })} · {f.dateTime(mail.created_at)}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="p-5 text-sm text-muted sm:px-6">{t("none")}</p>
      )}
    </Card>
  );
}

async function Comments({ comments }: { comments: ShareComment[] }) {
  const names = await resumeTitles(comments.map((comment) => comment.resume_id));
  const t = await getTranslations("comments");
  const f = formatter(await getLocale());
  return (
    <Card>
      <SectionTitle className="border-b border-line p-5 font-semibold sm:px-6">{t("title")}</SectionTitle>
      {comments.length ? (
        <ul className="divide-y divide-line">
          {comments.map((comment) => (
            <li key={comment.id} className="grid gap-3 px-5 py-4 sm:px-6" data-comment={comment.status}>
              <div className="flex flex-wrap items-center gap-3">
                <p className="min-w-0 flex-1 text-sm text-muted">
                  <bdi className="font-medium text-fg">{comment.author}</bdi> · <bdi>{names.get(comment.resume_id)}</bdi> · {f.dateTime(comment.created_at)}
                </p>
                <Badge tone={comment.status === "open" ? "warning" : "neutral"}>{t(`states.${comment.status}`)}</Badge>
              </div>
              {comment.quote ? (
                <p dir="auto" className={`border-s-2 border-line-strong ps-3 text-sm ${comment.proposal ? "text-muted line-through" : ""}`}>
                  {comment.quote}
                </p>
              ) : null}
              {comment.proposal ? (
                <p dir="auto" className="border-s-2 border-line-strong ps-3 text-sm font-medium">
                  {comment.proposal}
                </p>
              ) : null}
              {comment.text ? (
                <p dir="auto" className="whitespace-pre-line text-sm">
                  {comment.text}
                </p>
              ) : null}
              {comment.status === "open" ? (
                <div className="flex flex-wrap gap-2">
                  {comment.proposal ? (
                    <ActionButton action={acceptComment} fields={{ id: comment.id }} size="sm" success={t("accepted")}>
                      {t("accept")}
                    </ActionButton>
                  ) : null}
                  <ActionButton action={closeComment} fields={{ id: comment.id }} size="sm" variant="ghost">
                    {t("close")}
                  </ActionButton>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="p-5 text-sm text-muted sm:px-6">{t("none")}</p>
      )}
    </Card>
  );
}

export default async function SharesPage({ params, searchParams }: PageProps) {
  await pageLocale(params);
  const t = await getTranslations("shares");
  const mail = await getTranslations("mail");
  const sp = await searchParams;
  const chosen = param(sp, "resume");
  const view = VIEWS.find((name) => name === param(sp, "view")) ?? "links";
  const page = historyWindow(param(sp, "cursor"));
  const [resumes, comments, rows] = await Promise.all([
    resumeChoices({ chosen }),
    call<ShareComment[]>("GET", "/v1/share-comments").then(unwrap),
    view === "links" ? call<ShareLink[]>("GET", "/v1/share-links", { query: page.query }).then(unwrap) : [],
  ]);
  const { items: links, next } = page.read(rows);
  const now = rightNow();
  const closed = links.filter((link) => link.revoked_at || Date.parse(link.expires_at) <= now).map((link) => link.id);
  const waiting = comments.filter((comment) => comment.status === "open").length;
  const nothing = (
    <Alert
      title={t("noResume")}
      action={
        <Button asChild size="sm">
          <AppLink href="/resumes/new"><Plus aria-hidden /> {t("makeResume")}</AppLink>
        </Button>
      }
    />
  );
  return (
    <>
      <div className="workspace-intro section-intro">
        <PageHeader title={t("title")} description={t("description")} />
        <ProductFigure panel scene="share" />
      </div>
      <ViewTabs
        label={t("title")}
        current={view}
        items={VIEWS.map((value) => ({ value, icon: TAB_ICONS[value], label: value === "comments" && waiting ? t("tabs.waiting", { n: waiting }) : t(`tabs.${value}`), href: `/shares?view=${value}${chosen ? `&resume=${chosen}` : ""}` }))}
      />
      {view === "comments" ? (
        <Comments comments={comments} />
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-[24rem_minmax(0,1fr)]">
          {view === "mail" ? (
            <Section icon={<Mail aria-hidden />} title={mail("new")} description={mail("limit")}>
              {resumes.options.length ? <MailForm resumes={resumes} chosen={chosen} /> : nothing}
            </Section>
          ) : (
            <Section icon={<Link2 aria-hidden />} title={t("new")} description={t("limit")}>
              {resumes.options.length ? <ShareForm resumes={resumes} chosen={chosen} closed={closed} /> : nothing}
            </Section>
          )}
          {view === "mail" ? <Mails /> : <Links params={sp} links={links} next={next} />}
        </div>
      )}
    </>
  );
}
