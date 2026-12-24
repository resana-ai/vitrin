"use server";

import { getLocale, getTranslations } from "next-intl/server";
import { call } from "@/lib/api/raw";
import type { components } from "@/lib/api/schema";
import { formatter } from "@/lib/format";

export type HistoryKind = "exports" | "letters" | "shares" | "facts" | "import";
export type FactView = "confirmed" | "pending" | "rejected";
export type ExportFilters = { language: string; from_date: string | null; to_date: string | null };
export type HistoryAnswer =
  | { error: "invalid" | "unavailable" | "expired" | "denied" }
  | { total: number; items: { id: string; title: string; date: string; href: string }[] };

const paths = { exports: "exports", letters: "cover-letters", facts: "facts", shares: "share-links", import: "imports" };

export async function findHistory(
  kind: HistoryKind, state: FactView | null, text: string, offset: number,
  filters?: ExportFilters,
): Promise<HistoryAnswer> {
  const exportFilter = kind === "exports" && filters ? {
    language: filters.language || undefined,
    from_date: filters.from_date || undefined,
    to_date: filters.to_date || undefined,
  } : {};
  const hasFilter = Object.values(exportFilter).some(Boolean);
  if (
    typeof kind !== "string" || !Object.hasOwn(paths, kind) ||
    (kind === "facts" ? !["confirmed", "pending", "rejected"].includes(state ?? "") : state !== null) ||
    !Number.isSafeInteger(offset) || offset < 0 || offset > 100_000 ||
    typeof text !== "string" || text.length > 160 || ((!hasFilter || text.trim()) && !/[\p{L}\p{N}]/u.test(text))
  ) return { error: "invalid" };
  try {
    const result = await call<components["schemas"]["HistoryResult"]>("POST", `/v1/${paths[kind]}/search`, {
      body: { query: text.trim() || undefined, state, offset, limit: 10, ...exportFilter },
    });
    if (result.response.status === 401) return { error: "expired" };
    if (result.response.status === 403) return { error: "denied" };
    if (result.response.status === 422) return { error: "invalid" };
    if (!result.response.ok || !result.data) return { error: "unavailable" };
    const f = formatter(await getLocale());
    const t = kind === "import" || kind === "exports" ? await getTranslations() : null;
    const size = kind === "facts" ? 100 : 50;
    return {
      total: result.data.total,
      items: result.data.items.map(item => {
        const params = new URLSearchParams({ cursor: String(Math.floor(item.position / size) * size) });
        if (state) params.set("view", state);
        let title = item.title;
        if (t && kind === "exports") {
          const parts = item.title.split(" · ");
          const state = parts.pop(), language = parts.pop(), format = parts.pop();
          const revision = parts.at(-1)?.match(/^v(\d+)$/);
          if (revision) parts.pop();
          if (format && language && t.has(`exports.formats.${format}`) && (language === "fa" || language === "en")) {
            title = [
              parts.join(" · ") || t("exports.deletedResume"),
              revision && t("exports.revision", { n:Number(revision[1]) }),
              t(`exports.formats.${format}`), t(`editor.${language}`),
              state === "failed" && t("exports.failedExport"),
            ].filter(Boolean).join(" · ");
          }
        } else if (t) {
          const [source, status] = title.split(" · ");
          if (t.has(`imports.kinds.${source}`) && t.has(`status.${status}`)) {
            title = `${t(`imports.kinds.${source}`)} · ${t(`status.${status}`)}`;
          }
        }
        return {
          id: item.id,
          title,
          date: f.dateTime(item.at),
          href: `/${kind}?${params.toString()}#record-${item.id}`,
        };
      }),
    };
  } catch {
    return { error: "unavailable" };
  }
}
