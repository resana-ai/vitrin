"use client";

import { Button } from "@resana/ui/button";
import { Input } from "@resana/ui/input";
import { NativeSelect } from "@resana/ui/select";
import { FilterX, Search } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useLayoutEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter } from "@/i18n/navigation";

export interface FilterSelect {
  name: string;
  label: string;
  options: { value: string; label: string }[];
}

interface Draft {
  base: string;
  query: string;
  sent: string[];
}

/**
 * Search box + selects bound to the URL (`?q=…&status=…`), so filters survive reloads, can be
 * shared as links, and the server component re-renders the list. Changing a filter drops the cursor.
 */
export function FilterBar({ search, selects = [] }: { search?: string; selects?: FilterSelect[] }) {
  const t = useTranslations("common");
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const [pending, start] = useTransition();
  const current = params.toString();
  const [draft, setDraft] = useState<Draft | null>(null);
  const timer = useRef<number | undefined>(undefined);

  // History and links replace the draft. An older response to our own navigation
  // can arrive while the person is already entering the next search.
  if (draft && draft.base !== current) {
    const index = draft.sent.indexOf(current);
    setDraft(
      index < 0 || current === draft.query
        ? null
        : { base: current, query: draft.query, sent: draft.sent.slice(index + 1) },
    );
  }
  const filters = new URLSearchParams(draft?.query ?? current);

  // Next can hide the list in an Activity without discarding its state.
  // Only input events schedule writes, never mounting or revealing the page.
  useLayoutEffect(
    () => () => {
      window.clearTimeout(timer.current);
      setDraft(null);
    },
    [pathname],
  );
  useLayoutEffect(() => {
    if (!draft) window.clearTimeout(timer.current);
  }, [draft]);

  const push = (changes: Record<string, string>, delay = false) => {
    window.clearTimeout(timer.current);
    const next = new URLSearchParams(filters);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    const sent = draft?.sent ?? [];
    if (delay && !sent.length && (next.get("q") ?? "") === (params.get("q") ?? "")) {
      setDraft(null);
      return;
    }
    next.delete("cursor");
    const query = next.toString();
    setDraft({ base: current, query, sent });
    const commit = () => {
      setDraft((edit) => edit && { ...edit, sent: [...edit.sent, query] });
      start(() => router.replace(`${pathname}${query ? `?${query}` : ""}` as never, { scroll: false }));
    };
    if (delay) timer.current = window.setTimeout(commit, 350);
    else commit();
  };

  const names = [...(search === undefined ? [] : ["q"]), ...selects.map((select) => select.name)];
  const clear = () => {
    push(Object.fromEntries(names.map((name) => [name, ""])));
  };

  return (
    <div role="search" aria-busy={pending} className="mb-4 flex flex-wrap items-center gap-2">
      {search !== undefined ? (
        <div className="relative min-w-56 flex-1">
          <Search
            aria-hidden
            className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted"
          />
          <Input
            type="search"
            value={filters.get("q") ?? ""}
            onChange={(event) => push({ q: event.target.value }, true)}
            placeholder={search}
            aria-label={search || t("search")}
            className="ps-9"
          />
        </div>
      ) : null}
      {selects.map((select) => (
        <NativeSelect
          key={select.name}
          aria-label={select.label}
          value={filters.get(select.name) ?? ""}
          onChange={(event) => push({ [select.name]: event.target.value })}
          className="min-w-40"
        >
          <option value="">{select.label}</option>
          {select.options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </NativeSelect>
      ))}
      {names.some((name) => filters.get(name)) ? (
        <Button variant="ghost" size="sm" onClick={clear}>
          <FilterX aria-hidden /> {t("clearFilters")}
        </Button>
      ) : null}
    </div>
  );
}
