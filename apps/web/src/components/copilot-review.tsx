"use client";

import { ArrowUpRight, ChevronDown, Sparkles } from "lucide-react";
import { useId, useState, useSyncExternalStore } from "react";
import type { copilotContext } from "@/lib/copilot";

type Context = ReturnType<typeof copilotContext>;
type Lang = "en" | "fa";

export const playbooks = [
  {
    id: "vitrin_resumes",
    guided: true,
    en: "List my résumés",
    fa: "فهرست رزومه‌های من",
    steps: [{ en: "Vitrin · My résumés and their scores", fa: "ویترین · رزومه‌های من و امتیازشان" }],
  },
  {
    id: "job_search",
    guided: true,
    en: "Find openings and check my résumés",
    fa: "یافتن فرصت‌ها و مرور رزومه‌ها",
    steps: [
      { en: "Jaryan · Openings for this job", fa: "جریان · آگهی‌های این شغل" },
      { en: "Vitrin · My résumés", fa: "ویترین · رزومه‌های من" },
      { en: "Jooya · Applications I already have", fa: "جویا · درخواست‌های فعلی من" },
    ],
  },
] as const;

/** Suggest a task using the section alone. Never forward the page or a record ID. */
export function suggested(pathname = "/") {
  const section = pathname.split(/[?#]/, 1)[0]?.replace(/^\/(?:fa|en)(?=\/|$)/, "").split("/")[1] ?? "";
  const related: Readonly<Record<string, string>> = {
    tailor: "job_search",
    letters: "job_search",
  };
  return playbooks.find((plan) => plan.id === related[section]) ?? playbooks[0];
}

export function contextualPlaybooks(pathname?: string) {
  const first = suggested(pathname);
  return [first, ...playbooks.filter((plan) => plan !== first)];
}

export function reviewUrl(context: NonNullable<Context>, lang: Lang, plan: (typeof playbooks)[number]) {
  const url = new URL(context.url);
  url.search = new URLSearchParams({ org: context.org, lang, playbook: plan.id }).toString();
  return url.href;
}

/** Open the relevant task for human review. Never attach a page path or user-entered text. */
export function ReviewLink({
  context, locale, topic,
}: {
  context: Context;
  locale: string;
  topic: (typeof playbooks)[number]["id"];
}) {
  const plan = playbooks.find((item) => item.id === topic);
  if (!context || !plan) return null;
  const lang = locale === "fa" ? "fa" : "en";
  const target = new URL(reviewUrl(context, lang, plan));
  target.searchParams.set("guidance", "actions");
  return (
    <a
      href={target.href}
      target="_blank"
      rel="noopener noreferrer"
      data-review-topic={topic}
      className="flex min-h-11 min-w-0 items-center gap-3 rounded-control border border-line px-3 py-2 text-sm hover:border-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <Sparkles aria-hidden className="size-4 shrink-0" />
      <span className="grid min-w-0 gap-1">
        <span className="font-medium">{plan[lang]}</span>
        <span className="text-xs text-muted">
          {lang === "fa" ? "پیش از شروع در دستیار رسانا بررسی کنید" : "Review in Resana Copilot before starting"}
        </span>
      </span>
      <ArrowUpRight aria-hidden className="ms-auto size-4 shrink-0 rtl:-scale-x-100" />
    </a>
  );
}

const subscribeHydration = () => () => undefined;

/** Selection only prepares a link. The user reviews inputs and starts the run inside Core. */
export function CopilotReview({ context, locale }: { context: Context; locale: string }) {
  const ready = useSyncExternalStore(subscribeHydration, () => true, () => false);
  const previewId = useId();
  const windowId = useId();
  const [selected, setSelected] = useState<string>(playbooks[0].id);
  if (!context) return null;
  const lang = locale === "fa" ? "fa" : "en";
  const fa = lang === "fa";
  const plan = playbooks.find((item) => item.id === selected) ?? playbooks[0];
  return (
    <section aria-label={fa ? "دستیار رسانا" : "Resana Copilot"} className="copilot-review">
      <div className="review-controls">
        <strong>
          <Sparkles aria-hidden />
          {fa ? "دستیار رسانا" : "Resana Copilot"}
        </strong>
        <div className="review-choice">
          <span aria-hidden className="review-selection">{plan[lang]}</span>
          <ChevronDown aria-hidden />
          <select
            aria-label={fa ? "انتخاب کار" : "Choose a workflow"}
            aria-describedby={previewId}
            disabled={!ready}
            value={plan.id}
            onChange={(event) => setSelected(event.target.value)}
          >
            {playbooks.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry[lang]}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div id={previewId} aria-live="polite" aria-atomic="true" className="review-details">
        <ol>
          {plan.steps.map((step, i) => (
            <li key={step.en}>
              <b aria-hidden>{(i + 1).toLocaleString(fa ? "fa-IR" : "en")}</b>
              {step[lang]}
            </li>
          ))}
        </ol>
        <span>
          {plan.id === "job_search" && (fa ? "عنوان شغلی را در رسانا وارد کنید. " : "Enter the role in Resana. ")}
          {fa ? "فقط وقتی شروع می‌شود که در رسانا تأیید کنید" : "Starts only when you confirm in Resana."}
        </span>
      </div>
      <a href={reviewUrl(context, lang, plan)} target="_blank" rel="noopener noreferrer" aria-describedby={windowId}>
        {fa ? "بررسی در رسانا" : "Review in Resana"}
        <ArrowUpRight aria-hidden />
      </a>
      <span className="sr-only" id={windowId}>
        {fa ? "در زبانهٔ تازه باز می‌شود." : "Opens in a new tab."}
      </span>
    </section>
  );
}
