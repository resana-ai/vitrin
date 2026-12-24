"use client";

import { Input } from "@resana/ui/input";
import { Search } from "lucide-react";
import { useTranslations } from "next-intl";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { findResumes } from "@/lib/mutations";
import type { Choice, Choices } from "@/lib/resumes";
import { useDebounced } from "./action-form";
import { SelectField } from "./form-field";

interface Props {
  name: string;
  label: ReactNode;
  resumes: Choices;
  kind?: "master";
  defaultValue?: string | null;
  /** Choices before the résumés, always there. */
  first?: Choice[];
  /** How a résumé is written in this field, when not by its id and title. */
  as?: (resume: Choice) => Choice;
  onValueChange?: (value: string) => void;
}

const same = (resume: Choice) => resume;

/** Chooses one résumé. Somebody with more than the list holds gets a search over all of them. */
export function ResumeField({ name, label, resumes, kind, defaultValue, first = [], as = same, onValueChange }: Props) {
  const t = useTranslations("resumeField");
  const [found, setFound] = useState(resumes.options);
  const [none, setNone] = useState(false);
  const options = [...first, ...found.map(as)];
  const [value, setValue] = useState(options.some((option) => option.value === defaultValue) ? defaultValue! : (options[0]?.value ?? ""));
  const [q, setQ] = useState("");
  const typed = useDebounced(q.trim(), 300);
  const asked = useRef("");
  const choose = (next: string) => {
    setValue(next);
    onValueChange?.(next);
  };

  useEffect(() => {
    if (typed === asked.current) return;
    asked.current = typed;
    void findResumes(typed, kind).then((result) => {
      if (asked.current !== typed) return; // a later word was asked for in the meantime
      const hits = result.ok ? (result.data ?? []) : [];
      setNone(!hits.length);
      if (!hits.length) return;
      setFound(hits);
      choose(as(hits[0]!).value);
    });
    // only the typed words start a search
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typed]);

  return (
    <div className="grid content-start gap-2">
      <SelectField name={name} label={label} value={value} onChange={(event) => choose(event.target.value)} options={options} />
      {resumes.total > resumes.options.length ? (
        <>
          <div className="relative">
            <Search aria-hidden className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <Input
              type="search"
              value={q}
              maxLength={200}
              aria-label={t("search")}
              placeholder={t("search")}
              className="ps-9"
              onChange={(event) => setQ(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") event.preventDefault(); // it searches; it does not send the form
              }}
            />
          </div>
          <p role="status" className="text-xs text-muted">
            {none ? t("none") : t("many", { n: resumes.total, shown: found.length })}
          </p>
        </>
      ) : null}
    </div>
  );
}
