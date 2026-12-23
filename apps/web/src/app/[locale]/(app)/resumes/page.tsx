import { Badge } from "@resana/ui/badge";
import { Button } from "@resana/ui/button";
import { Card } from "@resana/ui/card";
import { EmptyState } from "@resana/ui/empty-state";
import { PageHeader } from "@resana/ui/page-header";
import { Copy, FileDown, Plus, RotateCcw, Trash2 } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { ActionButton } from "@/components/action-form";
import { AppLink } from "@/components/app-link";
import { CopilotReview } from "@/components/copilot-review";
import { FilterBar } from "@/components/filter-bar";
import { Pager, param } from "@/components/pager";
import { NextSteps } from "@/components/next-steps";
import { ProductFigure } from "@/components/product-figure";
import { ViewTabs } from "@/components/view-tabs";
import { call } from "@/lib/api/raw";
import { unwrap } from "@/lib/api/server";
import { BRAND_ID } from "@/lib/constants";
import { copilotContext } from "@/lib/copilot";
import { formatter } from "@/lib/format";
import { deleteResume, duplicateResume, restoreResume } from "@/lib/mutations";
import { pageLocale, type PageProps, titled } from "@/lib/page";
import { getMe } from "@/lib/session";
import type { Resume } from "@/lib/types";
import { Signed } from "@/components/signs";

export const generateMetadata = titled("resumes");

/** Résumés on one page of the list. */
const PAGE = 50;
const SORTS = ["created", "title"] as const;

export default async function ResumesPage({ params, searchParams }: PageProps) {
  await pageLocale(params);
  const sp = await searchParams;
  const trash = param(sp, "view") === "trash";
  const q = param(sp, "q")?.slice(0, 200);
  const kind = (["master", "variant"] as const).find((value) => value === param(sp, "kind"));
  const language = (["fa", "en"] as const).find((value) => value === param(sp, "language"));
  const cursor = param(sp, "cursor");
  const offset = cursor && /^\d{1,5}$/.test(cursor) ? Number(cursor) : 0;
  const filtered = Boolean(q || kind || language);
  const t = await getTranslations("resumes");
  const common = await getTranslations("common");
  const f = formatter(await getLocale());
  const me = await getMe();
  const answer = await call<Resume[]>("GET", "/v1/resumes", {
    query: { deleted: trash, q, kind, language, sort: SORTS.find((value) => value === param(sp, "sort")), limit: PAGE, offset },
  });
  const resumes = unwrap(answer);
  const total = Number(answer.response.headers.get("x-total-count") ?? resumes.length);
  const from = (r: Resume) => {
    const job = f.list([r.target_job?.title, r.target_job?.company]);
    return [job, r.parent_title ? t("from", { title: r.parent_title }) : ""].filter(Boolean).join(" · ");
  };
  return (
    <>
      <div className="workspace-intro section-intro">
        <PageHeader
          title={t("title")}
          description={t("description")}
          actions={
            <Button asChild>
              <AppLink href="/resumes/new">
                <Plus aria-hidden /> {t("new")}
              </AppLink>
            </Button>
          }
        />
        <ProductFigure panel scene="resumes" />
      </div>
      <CopilotReview locale={f.locale} context={copilotContext(me?.org_id, me?.orgs)} />
      {trash ? null : <NextSteps />}
      <ViewTabs
        label={t("title")}
        current={trash ? "trash" : "mine"}
        items={[
          { value: "mine", label: t("mine"), href: "/resumes" },
          { value: "trash", label: t("trash"), href: "/resumes?view=trash" },
        ]}
      />
      {total || filtered ? (
        <FilterBar
          key={trash ? "trash" : "mine"}
          search={t("search")}
          selects={[
            { name: "kind", label: t("allKinds"), options: [{ value: "master", label: t("master") }, { value: "variant", label: t("variant") }] },
            { name: "language", label: t("anyLanguage"), options: [{ value: "fa", label: t("persian") }, { value: "en", label: t("english") }] },
            { name: "sort", label: t("sort.updated"), options: SORTS.map((value) => ({ value, label: t(`sort.${value}`) })) },
          ]}
        />
      ) : null}
      {resumes.length ? (
        <p role="status" className="mb-3 text-sm text-muted">
          {t("found", { n: total, shown: f.number(total) })}
        </p>
      ) : null}
      {resumes.length ? (
        <Card>
          <ul className="divide-y divide-line">
            {resumes.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4 sm:px-6">
                <div className="min-w-0 flex-1 basis-60 [overflow-wrap:anywhere]">
                  {trash ? (
                    <p className="font-medium">
                      <bdi>{r.title}</bdi>
                    </p>
                  ) : (
                    <AppLink href={`/resumes/${r.id}`} dir="auto" className="block content-center font-medium max-sm:min-h-11 underline-offset-4 hover:underline">
                      {r.title}
                    </AppLink>
                  )}
                  {from(r) ? <p className="text-sm text-muted">{from(r)}</p> : null}
                </div>
                {r.kind === "variant" ? <Badge>{t("variant")}</Badge> : null}
                <p className="text-sm text-muted">{trash ? t("deletedOn", { date: f.date(r.deleted_at) }) : t("changedOn", { date: f.date(r.updated_at) })}</p>
                {trash ? (
                  <ActionButton action={restoreResume} fields={{ id: r.id }} success={t("restored")} variant="outline" size="sm" className="max-sm:min-h-11">
                    <RotateCcw aria-hidden /> {t("restore")}
                  </ActionButton>
                ) : (
                  <span className="flex">
                    <Button asChild variant="ghost" size="icon" className="max-sm:size-11">
                      <AppLink href={`/exports?resume=${r.id}`} aria-label={t("file", { title: r.title })}>
                        <FileDown aria-hidden />
                      </AppLink>
                    </Button>
                    <ActionButton action={duplicateResume} fields={{ id: r.id, title: r.title }} variant="ghost" size="icon" className="max-sm:size-11" aria-label={t("copy", { title: r.title })}>
                      <Copy aria-hidden />
                    </ActionButton>
                    <ActionButton
                      action={deleteResume}
                      fields={{ id: r.id }}
                      success={t("deleted")}
                      variant="ghost"
                      size="icon"
                      className="max-sm:size-11"
                      aria-label={t("remove", { title: r.title })}
                      confirm={{ title: t("removeTitle", { title: r.title }), description: t("removeBody"), label: common("delete"), tone: "danger" }}
                    >
                      <Trash2 aria-hidden />
                    </ActionButton>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </Card>
      ) : (
        <Card>
          <EmptyState
            art={filtered ? "search" : "document"}
            product={BRAND_ID}
            locale={f.locale}
            title={filtered ? t("noMatch") : trash ? t("trashEmpty") : t("empty")}
            description={filtered ? t("noMatchBody") : trash ? t("trashBody") : t("emptyBody")}
            actions={
              trash || filtered ? null : (
                <>
                  <Button asChild>
                    <AppLink href="/resumes/new">
                      <Signed>{t("new")}</Signed>
                    </AppLink>
                  </Button>
                  <Button asChild variant="outline">
                    <AppLink href="/import">
                      <Signed>{t("import")}</Signed>
                    </AppLink>
                  </Button>
                </>
              )
            }
          />
        </Card>
      )}
      <Pager path="/resumes" params={sp} next={offset + resumes.length < total ? String(offset + PAGE) : null} />
    </>
  );
}
