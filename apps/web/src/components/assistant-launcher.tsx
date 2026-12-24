"use client";

import { Button } from "@resana/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@resana/ui/dialog";
import { ArrowUpRight, ListChecks, ScanText, ShieldCheck, Sparkles } from "lucide-react";
import { useId, useRef, useState, useSyncExternalStore } from "react";
import type { copilotContext } from "@/lib/copilot";
import { playbooks, reviewUrl, suggested } from "./copilot-review";

type Context = NonNullable<ReturnType<typeof copilotContext>>;
type Mode = "actions" | "risks" | "raw";

const subscribeHydration = () => () => undefined;

const modes = [
  { value: "actions", icon: ListChecks, en: "Next steps", fa: "قدم‌های بعدی" },
  { value: "risks", icon: ShieldCheck, en: "Risks", fa: "ریسک‌ها" },
  { value: "raw", icon: ScanText, en: "Records only", fa: "فقط سوابق" },
] as const;

export function useAssistantLauncher(scope = "current") {
  const [active, setActive] = useState<string | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  function open() {
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setActive(scope);
  }
  function restore() {
    const origin = opener.current;
    const fallback = document.querySelector<HTMLElement>('[data-slot="header-assistant"],[data-public-assistant]');
    const restoreTo = origin?.isConnected && origin !== document.body && origin.getClientRects().length
      ? origin : fallback ?? origin;
    restoreTo?.focus({ preventScroll: true });
    if (restoreTo) {
      const rect = restoreTo.getBoundingClientRect();
      if (rect.top < 0 || rect.bottom > window.innerHeight) {
        restoreTo.scrollIntoView?.({ block: "nearest", behavior: "instant" });
      }
    }
    opener.current = null;
  }
  return { open, shown: active === scope, close: () => setActive(null), restore };
}

type Entry = Context | (Pick<Context, "url"> & { signedIn?: boolean });
type Props = ReturnType<typeof useAssistantLauncher> & { context: Entry; locale: string; pathname: string };

/** A direct link and the review dialog should both use the current section's task. */
export function launcherHref(context: Entry, locale: string, pathname: string, plan = suggested(pathname)) {
  const lang = locale === "fa" ? "fa" : "en";
  if ("org" in context) return reviewUrl(context, lang, plan);
  const url = new URL(context.url);
  url.search = new URLSearchParams({ lang, playbook: plan.id }).toString();
  return url.href;
}

/** No session data or page path is available on the landing page and in the guide. */
export function PublicAssistant({ url, locale, pathname = "/" }: { url: string; locale: string; pathname?: string }) {
  const launcher = useAssistantLauncher();
  // The streamed button can be visible before the dialog has a click handler.
  const ready = useSyncExternalStore(subscribeHydration, () => true, () => false);
  const fa = locale === "fa";
  const label = fa ? "دستیار رسانا" : "Resana Copilot";
  return (
    <>
      <Button
        data-public-assistant=""
        disabled={!ready}
        variant="ghost"
        size="sm"
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={launcher.shown}
        title={label}
        onClick={(event) => {
          // Some touch browsers don't focus a button when it is tapped.
          event.currentTarget.focus({ preventScroll: true });
          launcher.open();
        }}
      >
        <Sparkles aria-hidden className="size-4" />
        <span className="hidden md:inline">{fa ? "دستیار" : "Copilot"}</span>
      </Button>
      <AssistantLauncher {...launcher} context={{ url }} locale={locale} pathname={pathname} />
    </>
  );
}

export function AssistantLauncher({ context, locale, pathname, shown, close, restore }: Props) {
  return (
    <Dialog open={shown} onOpenChange={(value) => { if (!value) close(); }}>
      <DialogContent
        dir={locale === "fa" ? "rtl" : "ltr"}
        className="p-5 sm:p-6 [&>button:last-child]:size-11 [&>button:last-child]:end-2 [&>button:last-child]:top-2"
        onCloseAutoFocus={(event) => { event.preventDefault(); restore(); }}
      >
        <WorkflowPanel context={context} locale={locale} pathname={pathname} />
      </DialogContent>
    </Dialog>
  );
}

function WorkflowPanel({ context, locale, pathname }: Pick<Props, "context" | "locale" | "pathname">) {
  const lang = locale === "fa" ? "fa" : "en";
  const fa = lang === "fa";
  const group = useId();
  const [chosen, setChosen] = useState<string>(() => suggested(pathname).id);
  const [mode, setMode] = useState<Mode>("actions");
  const plan = playbooks.find((item) => item.id === chosen) ?? playbooks[0];
  const connected = "org" in context;
  const guided = connected && plan.guided;
  const url = new URL(launcherHref(context, lang, pathname, plan));
  if (guided) url.searchParams.set("guidance", mode);
  return (
    <>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <Sparkles className="size-5" aria-hidden />
          {fa ? "دستیار رسانا" : "Resana Copilot"}
        </DialogTitle>
        <DialogDescription>
          {fa ? "کار را انتخاب کنید و پیش از شروع، مراحل را در رسانا بررسی کنید." :
            "Choose a task, then review it in Resana before you start."}
        </DialogDescription>
      </DialogHeader>
      <label className="grid gap-2 text-sm font-medium">
        {fa ? "می‌خواهید چه کاری انجام دهید؟" : "What would you like to do?"}
        <select
          className="min-h-11 w-full min-w-0 rounded-control border border-line bg-surface px-3 text-sm focus-visible:outline-2 focus-visible:outline-ring"
          value={chosen}
          onChange={(event) => setChosen(event.target.value)}
        >
          {playbooks.map((entry) => <option key={entry.id} value={entry.id}>{entry[lang]}</option>)}
        </select>
      </label>
      <div aria-live="polite" aria-atomic="true" className="my-5">
        <ol className="grid gap-3">
          {plan.steps.map((step, index) => (
            <li key={step.en} className="flex items-start gap-3 text-sm leading-6">
              <span aria-hidden className="flex size-6 shrink-0 items-center justify-center rounded-full bg-surface-2 text-xs font-medium">
                {(index + 1).toLocaleString(fa ? "fa-IR" : "en")}
              </span>
              <span>{step[lang]}</span>
            </li>
          ))}
        </ol>
      </div>
      {guided && (
        <div className="grid grid-cols-3 gap-1 rounded-control bg-surface-2 p-1" role="radiogroup" aria-label={fa ? "نوع پاسخ" : "Response type"}>
          {modes.map((choice) => (
            <label key={choice.value} className="min-w-0 cursor-pointer">
              <input type="radio" className="peer sr-only" name={group} value={choice.value} checked={choice.value === mode}
                onChange={() => setMode(choice.value)} />
              <span className="flex min-h-11 flex-col items-center justify-center gap-1 rounded-control px-1 py-2 text-center text-xs text-muted peer-checked:bg-surface peer-checked:font-semibold peer-checked:text-fg peer-focus-visible:outline-2 peer-focus-visible:outline-ring sm:flex-row sm:gap-2">
                <choice.icon className="size-4 shrink-0" aria-hidden />
                {choice[lang]}
              </span>
            </label>
          ))}
        </div>
      )}
      <p className="my-4 text-xs leading-6 text-muted" role="status">
        {!connected && context.signedIn
          ? (fa ? "پیش از شروع، فضای کارتان را در رسانا انتخاب کنید. هنوز کاری انجام نشده است." :
            "Choose your workspace in Resana before starting. Nothing has run yet.")
          : !connected
          ? (fa ? "در رسانا وارد شوید و فضای کاری و مراحل را بررسی کنید. هنوز هیچ کاری اجرا نشده است." :
            "Sign in to Resana and check your workspace and steps before starting. Nothing has run yet.")
          : guided ? mode === "raw"
          ? (fa ? "فقط سوابق خوانده می‌شود. برای تحلیل به مدل فرستاده نمی‌شود." : "Read the records without sending them to an AI model for analysis.")
          : (fa ? "اگر هوش مصنوعی فعال باشد، رسانا با داده‌های محدود همین مراحل پیشنهاد می‌دهد." :
            "When AI is available, Resana uses a limited summary of these records to suggest what to check.")
          : (fa ? "هنوز کاری شروع نشده است." : "Nothing has run yet.")}
      </p>
      <Button asChild className="min-h-11 w-full">
        <a href={url.href} rel="noopener noreferrer" target="_blank">
          {fa ? "بررسی در رسانا" : "Review in Resana"}
          <ArrowUpRight aria-hidden className="size-4" />
        </a>
      </Button>
    </>
  );
}
