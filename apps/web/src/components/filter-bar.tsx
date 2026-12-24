"use client";

import { Button } from "@resana/ui/button";
import { Input } from "@resana/ui/input";
import { NativeSelect } from "@resana/ui/select";
import { FilterX, Search } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState, useTransition } from "react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { useDebounced } from "./action-form";

export interface FilterSelect {
  name: string;
  label: string;
  options: { value: string; label: string }[];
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
  const [q, setQ] = useState(params.get("q") ?? "");
  const debounced = useDebounced(q, 350);

  const push = (changes: Record<string, string>) => {
    const next = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    next.delete("cursor");
    const query = next.toString();
    start(() => router.replace(`${pathname}${query ? `?${query}` : ""}` as never, { scroll: false }));
  };

  const names = [...(search === undefined ? [] : ["q"]), ...selects.map((select) => select.name)];
  const clear = () => {
    setQ("");
    push(Object.fromEntries(names.map((name) => [name, ""])));
  };

  useEffect(() => {
    if ((params.get("q") ?? "") !== debounced) push({ q: debounced });
    // only the debounced text drives this effect
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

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
            value={q}
            onChange={(event) => setQ(event.target.value)}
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
          value={params.get(select.name) ?? ""}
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
      {names.some((name) => params.get(name)) ? (
        <Button variant="ghost" size="sm" onClick={clear}>
          <FilterX aria-hidden /> {t("clearFilters")}
        </Button>
      ) : null}
    </div>
  );
}
