"use client";

import { Button } from "@resana/ui/button";
import { Textarea } from "@resana/ui/input";
import { ArrowUpRight, BookOpenCheck, Check, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { type Ref, useId, useLayoutEffect, useRef, useState, useTransition } from "react";
import { AppLink } from "@/components/app-link";
import { decide } from "@/lib/mutations";
import type { Rewrite } from "@/lib/types";

/** Wording from the assistant. It stays outside the résumé until the person accepts it, as it is or edited. */
export function Offer({ reviewRef, title, before, evidence, suggestionId, text, onAccept, onReject }: {
  reviewRef?: Ref<HTMLDivElement>;
  title: string;
  before?: string;
  evidence?: Rewrite["evidence"];
  suggestionId?: string | null;
  text: string;
  onAccept: (text: string) => void;
  onReject: () => void;
}) {
  const t = useTranslations("editor");
  const errors = useTranslations("errors");
  const hint = useId();
  const [value, setValue] = useState(text);
  const [problem, setProblem] = useState("");
  const [pending, start] = useTransition();
  const current = useRef<{ onAccept: typeof onAccept; onReject: typeof onReject } | null>(null);
  useLayoutEffect(() => {
    current.current = { onAccept, onReject };
    return () => { current.current = null; };
  }, [onAccept, onReject]);
  const submit = (accept: boolean) => start(async () => {
    setProblem("");
    const next = value.trim();
    if (suggestionId) {
      try {
        const result = await decide(suggestionId, accept ? (next === text.trim() ? "accepted" : "edited") : "rejected");
        if (!result.ok) return setProblem(result.error.title);
      } catch {
        return setProblem(errors("genericBody"));
      }
    }
    // An edited, moved or removed source unmounts this review while the request is in flight.
    if (accept) current.current?.onAccept(next);
    else current.current?.onReject();
  });
  return (
    <div ref={reviewRef} className="grid min-w-0 gap-3 rounded-control border border-line-strong bg-surface-2 p-3" role="group" aria-label={title}>
      <div>
        <p className="text-sm font-medium">{title}</p>
        <p id={hint} className="text-sm text-muted">{t("reviewReady")}</p>
      </div>
      {before ? (
        <details className="rounded-control border border-line bg-surface px-3 py-2 text-sm" open>
          <summary className="min-h-8 cursor-pointer py-1 font-medium">
            <BookOpenCheck className="mx-1 inline size-4" aria-hidden />{t("evidence")}
          </summary>
          <blockquote dir="auto" className="my-2 break-words border-s-2 border-line-strong ps-3">{before}</blockquote>
          {evidence?.length ? (
            <ul className="divide-y divide-line">
              {evidence.map(fact => (
                <li key={fact.id}>
                  <AppLink
                    className="flex min-h-11 items-center gap-2 underline underline-offset-4"
                    href={`/facts?view=confirmed&cursor=${Math.floor(fact.position / 100) * 100}#record-${fact.id}`}
                    target="_blank" rel="noopener noreferrer"
                  >
                    <bdi className="min-w-0 break-words">{fact.label}</bdi>
                    <ArrowUpRight className="size-4 shrink-0" aria-hidden />
                    <span className="sr-only">{t("openEvidence")}</span>
                  </AppLink>
                </li>
              ))}
            </ul>
          ) : null}
        </details>
      ) : null}
      <Textarea dir="auto" rows={2} aria-label={title} aria-describedby={hint} disabled={pending} value={value} onChange={(event) => setValue(event.target.value)} />
      {problem ? <p role="alert" className="text-sm">{problem}</p> : null}
      <div className="flex flex-wrap gap-2">
        <Button size="sm" disabled={!value.trim() || pending} onClick={() => submit(true)}>
          <Check aria-hidden /> {t("accept")}
        </Button>
        <Button size="sm" variant="ghost" disabled={pending} onClick={() => submit(false)}>
          <X aria-hidden /> {t("reject")}
        </Button>
      </div>
    </div>
  );
}
