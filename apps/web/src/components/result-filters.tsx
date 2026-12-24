"use client";

import { Table, TBody } from "@resana/ui/table";
import { RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import { type ReactNode, useState } from "react";

type Row = { text: string; facets: (string | string[])[]; amount?: number };

type Props = {
  fa: boolean;
  title: string;
  search?: string;
  labels: string[];
  rows: Row[];
  maximum?: string;
  order?: [string, string];
  children: ReactNode[];
  header?: ReactNode;
  layout?: "list" | "grid" | "catalogue" | "groups";
};

// All comparisons operate on this authorized page. Search terms, including names,
// stay inside this component and are never written to the URL or browser storage.
function normalize(input: string) {
  return input.normalize("NFKC").trim().toLowerCase()
    .replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 0x6f0))
    .replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x660))
    .replace(/[يى]/g, "ی").replace(/ك/g, "ک").replace(/[\u064B-\u065F\u200C]/g, "");
}

function options(row: Row, index: number) {
  const values = row.facets[index] ?? [];
  return Array.isArray(values) ? values : [values];
}

const control = "h-10 w-full min-w-0 rounded-lg border border-line bg-surface px-3 text-sm text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current";

export function ResultFilters({ fa, title, search, rows, labels, children, header, layout = "list", maximum, order }: Props) {
  const [query, setQuery] = useState("");
  const [chosen, setChosen] = useState<Record<number, string>>({});
  const [limit, setLimit] = useState("");
  const [sort, setSort] = useState("");
  const text = (en: string, ir: string) => fa ? ir : en;
  const digits = (n: number) => n.toLocaleString(fa ? "fa-IR" : "en");
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  const raw = normalize(limit).replace(/[,٬]/g, "");
  const invalid = limit.trim() !== "" && (!/^\d+$/.test(raw) || !Number.isSafeInteger(Number(raw)));
  const groups = labels.map((_, i) => [...new Set(rows.flatMap(row => options(row, i)).filter(Boolean))]);
  const active = groups.map((values, i) => values.includes(chosen[i] ?? "") ? chosen[i] : "");
  const shown = rows.map((row, index) => ({ row, index })).filter(({ row }) => {
    if (invalid || (raw && (row.amount == null || row.amount > Number(raw)))) return false;
    if (!active.every((value, i) => !value || options(row, i).includes(value))) return false;
    const haystack = normalize([row.text, ...row.facets.flat()].join(" "));
    return terms.every(term => haystack.includes(term));
  });
  if (sort) shown.sort((a, b) => ((a.row.amount ?? 0) - (b.row.amount ?? 0)) * (sort === "asc" ? 1 : -1));
  const dirty = Boolean(query || active.some(Boolean) || limit || sort);
  function reset() {
    setQuery("");
    setChosen({});
    setLimit("");
    setSort("");
  }
  const contents = shown.map(({ index }) => children[index]);
  return (
    <section className="min-w-0 space-y-3" aria-label={title}>
      <div className="space-y-3 rounded-xl border border-line bg-surface/60 p-3 sm:p-4">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="inline-flex items-center gap-2 text-sm font-semibold">
            <SlidersHorizontal aria-hidden className="size-4" />{title}
          </span>
          <span aria-live="polite" aria-atomic="true" className="text-xs tabular-nums text-muted">
            {fa ? `${digits(shown.length)} از ${digits(rows.length)} مورد این صفحه` : `${digits(shown.length)} of ${digits(rows.length)} on this page`}
          </span>
          <button type="button" disabled={!dirty} onClick={reset}
            className="ms-auto inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2 text-xs hover:bg-surface-2 disabled:opacity-50">
            <RotateCcw className="size-3.5" aria-hidden />{text("Reset filters", "پاک کردن فیلترها")}
          </button>
        </div>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))] gap-3">
          {search && <label className="grid min-w-0 content-end gap-1 text-xs text-muted">
            {search}
            <span className="relative">
              <Search aria-hidden className="pointer-events-none absolute start-3 top-3 size-4" />
              <input type="search" autoComplete="off" className={control + " ps-9"} value={query}
                onChange={event => setQuery(event.target.value)} />
            </span>
          </label>}
          {labels.map((label, i) => (
            <label className="grid min-w-0 content-end gap-1 text-xs text-muted" key={label}>{label}
              <select className={control} value={active[i] || ""} onChange={event => setChosen({ ...chosen, [i]: event.target.value })}>
                <option value="">{text("All", "همه")}</option>
                {groups[i]?.map(value => <option key={value} value={value}>{value}</option>)}
              </select>
            </label>
          ))}
          {maximum && <label className="grid min-w-0 content-end gap-1 text-xs text-muted">{maximum}
            <input className={control} inputMode="numeric" value={limit} autoComplete="off" maxLength={20}
              placeholder={text("No limit", "بدون محدودیت")} aria-invalid={invalid}
              onChange={event => setLimit(event.target.value)} />
          </label>}
          {order && <label className="grid min-w-0 content-end gap-1 text-xs text-muted">{text("Sort by", "ترتیب نمایش")}
            <select className={control} value={sort} onChange={event => setSort(event.target.value)}>
              <option value="">{text("Original order", "ترتیب اصلی")}</option>
              <option value="asc">{order[0]}</option><option value="desc">{order[1]}</option>
            </select>
          </label>}
        </div>
      </div>
      {invalid ? <p role="alert" className="p-3 text-sm">{text("Enter a whole number of zero or more.", "عدد صحیح صفر یا بیشتر وارد کنید.")}</p>
       : !shown.length ? <p className="rounded-lg border border-dashed border-line p-5 text-center text-sm text-muted">
          {rows.length ? text("No matches on this page. Change or reset the filters.", "در این صفحه نتیجه‌ای نیست. فیلترها را تغییر دهید یا پاک کنید.")
            : text("No items available yet.", "هنوز موردی برای نمایش وجود ندارد.")}
        </p>
       : header ? <Table aria-label={title}>{header}<TBody>{contents}</TBody></Table>
       : layout === "catalogue" ? <div className="max-h-80 divide-y divide-line overflow-y-auto pe-2">{contents}</div>
       : layout === "groups" ? groups[0]?.map(group => {
          const matches = shown.filter(({ row }) => options(row, 0).includes(group));
          return matches.length ? <section key={group} className="space-y-3 pt-3">
            <h2 className="text-lg font-bold">{group}</h2>
            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{matches.map(({ index }) => children[index])}</ul>
          </section> : null;
        })
       : <ul className={layout === "grid" ? "grid gap-4 md:grid-cols-2 xl:grid-cols-3" : "divide-y divide-line"}>{contents}</ul>}
    </section>
  );
}
