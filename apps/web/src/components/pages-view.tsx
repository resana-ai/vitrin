import { useTranslations } from "next-intl";
import type { Pages } from "@/lib/design";
import type { Lang } from "@/lib/resume";

/** The pages of a résumé exactly as the file prints them, with the same words for those who listen. */
export function PagesView({ pages, lang, busy = false }: { pages: Pages; lang: Lang; busy?: boolean }) {
  const t = useTranslations("pages");
  return (
    <div className="grid gap-4" aria-busy={busy} data-pages={pages.count}>
      {pages.pages.map((page, i) => (
        // eslint-disable-next-line @next/next/no-img-element -- drawn for this answer only; there is no address to optimise
        <img key={i} src={page.image} width={page.width} height={page.height} alt="" className={`h-auto w-full rounded-card border border-line bg-white transition-opacity ${busy ? "opacity-60" : ""}`} />
      ))}
      <p className="text-center text-sm text-muted">{pages.count > pages.pages.length ? t("more", { shown: pages.pages.length, n: pages.count }) : t("count", { n: pages.count })}</p>
      <article className="sr-only" lang={lang} dir={lang === "fa" ? "rtl" : "ltr"} aria-label={t("text")}>
        {pages.text.split("\n").filter(Boolean).map((line, i) => (
          <p key={i}>{line}</p>
        ))}
      </article>
    </div>
  );
}
