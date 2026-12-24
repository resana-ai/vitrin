"use client";

import { Button } from "@resana/ui/button";
import { DatePicker } from "@resana/ui/date-picker";
import { ChevronLeft, ChevronRight, History, Search, X } from "lucide-react";
import { useId, useRef, useState } from "react";
import { findHistory, type ExportFilters, type HistoryAnswer, type HistoryKind, type FactView } from "@/lib/find-history";
import { AppLink } from "./app-link";

export function HistoryFinder({ kind, state = null, fa }: { kind: HistoryKind; state?: FactView | null; fa: boolean }) {
  const [text, setText] = useState("");
  const prefix = useId();
  const blank = { language: "", from_date: null, to_date: null };
  const [filters, setFilters] = useState<ExportFilters>(blank);
  const filtering = kind === "exports" && Object.values(filters).some(Boolean);
  const invalidRange = Boolean(filters.from_date && filters.to_date && filters.from_date > filters.to_date);
  const [result, setResult] = useState<HistoryAnswer>();
  const [offset, setOffset] = useState(0);
  const [pending, setPending] = useState(false);
  const request = useRef(0);
  const input = useRef<HTMLInputElement>(null);
  const say = (en: string, ir: string) => fa ? ir : en;
  const number = (n: number) => n.toLocaleString(fa ? "fa-IR" : "en");
  const [title, placeholder] = {
    import: [say("Search all imports", "جست‌وجو در همهٔ ورودی‌ها"), say("Source or status, e.g. LinkedIn or imported", "منبع یا وضعیت، مانند لینکدین یا آماده")],
    exports: [say("Search all exports", "جست‌وجو در همهٔ خروجی‌ها"), say("Role, company, resume or file format", "موقعیت شغلی، شرکت، نام رزومه یا قالب فایل")],
    letters: [say("Search all letters", "جست‌وجو در همهٔ نامه‌ها"), say("Employer, role or letter text", "شرکت، موقعیت یا متن نامه")],
    facts: [say("Search this list", "جست‌وجو در این فهرست"), say("Skill, name or type", "مهارت، نام یا نوع")],
    shares: [say("Search all links", "جست‌وجو در همهٔ پیوندها"), say("Resume title or purpose", "نام رزومه یا هدف اشتراک")],
  }[kind];
  const errors = {
    expired: say("Sign in again to search your records.", "برای جست‌وجوی سوابق دوباره وارد شوید."),
    denied: say("Your account cannot read this history.", "به این سوابق دسترسی ندارید."),
    invalid: say("Enter a word or number.", "یک کلمه یا عدد وارد کنید."),
    unavailable: say("Could not reach your history. Try again.", "دسترسی به سوابق ممکن نشد. دوباره تلاش کنید."),
  };

  function change(value: string) {
    request.current++;
    setText(value);
    setOffset(0);
    setResult(undefined);
    setPending(false);
  }

  async function run(start: number) {
    const id = ++request.current;
    setPending(true);
    const response = await findHistory(kind, state, text, start, filtering ? filters : undefined).catch(() => ({ error: "unavailable" } as const));
    if (id !== request.current) return;
    setResult(response);
    setOffset(start);
    setPending(false);
  }

  return (
    <details className="rounded-xl border border-line bg-surface px-4 py-3">
      <summary className="cursor-pointer text-sm font-medium focus-visible:outline-2">
        <History aria-hidden className="mx-2 inline size-4" />{title}
      </summary>
      <form role="search" aria-label={title} className="mt-4 flex min-w-0 flex-wrap items-end gap-2"
        onSubmit={event => { event.preventDefault(); void run(0); }}>
        {kind === "exports" ? (
          <fieldset className="grid min-w-0 basis-full gap-3 sm:grid-cols-3">
            <legend className="mb-2 text-sm text-muted">{say("Export dates in Tehran time", "تاریخ خروجی به وقت تهران")}</legend>
            <label className="grid gap-1.5 text-sm">
              {say("Language", "زبان")}
              <select value={filters.language}
                onChange={e => { setFilters({ ...filters, language: e.currentTarget.value }); change(text); }}
                className="h-10 min-w-0 rounded-lg border border-line bg-surface px-2 text-fg">
                <option value="">{say("All languages", "همهٔ زبان‌ها")}</option>
                <option value="fa">{say("Persian", "فارسی")}</option>
                <option value="en">{say("English", "انگلیسی")}</option>
              </select>
            </label>
            {(["from_date", "to_date"] as const).map(name => (
              <div key={name} className="grid min-w-0 gap-1.5 text-sm">
                <label htmlFor={prefix+name}>{name === "from_date" ? say("From", "از تاریخ") : say("Through", "تا تاریخ")}</label>
                <DatePicker id={prefix+name} value={filters[name]} aria-invalid={invalidRange}
                  onChange={value => { setFilters({ ...filters, [name]: value }); change(text); }} />
              </div>
            ))}
            {invalidRange ? <p role="alert" className="text-sm text-danger-fg sm:col-span-3">
              {say("Choose an end date on or after the start date.", "تاریخ پایان نباید پیش از تاریخ شروع باشد.")}
            </p> : null}
          </fieldset>
        ) : null}
        <label className="grid min-w-0 flex-1 basis-52 gap-1.5 text-sm">
          {placeholder}
          <input ref={input} type="search" dir="auto" maxLength={160} autoComplete="off" required={!filtering}
            className="h-10 w-full min-w-0 rounded-lg border border-line bg-surface px-3 text-fg focus-visible:outline-2"
            value={text} onChange={event => change(event.currentTarget.value)} />
        </label>
        <Button type="submit" disabled={pending || invalidRange || (!text.trim() && !filtering)}>
          <Search aria-hidden /> {say("Search", "جست‌وجو")}
        </Button>
        {text || filtering ? <Button variant="ghost" type="button" onClick={() => { setFilters(blank); change(""); input.current?.focus(); }}>
          <X aria-hidden /> {say("Clear", "پاک کردن")}
        </Button> : null}
      </form>
      <div role="status" className="mt-2 text-sm text-muted-fg">
        {pending ? say("Searching your history…", "در حال جست‌وجو در سوابق…")
          : !result ? say("Search includes all pages of this list.", "جست‌وجو همهٔ صفحه‌های این فهرست را در بر می‌گیرد.")
          : "error" in result ? errors[result.error]
          : !result.items.length ? say("No matches. Try a different word.", "نتیجه‌ای نبود. واژهٔ دیگری امتحان کنید.")
          : say(`${number(offset + 1)}–${number(offset + result.items.length)} of ${number(result.total)}`,
            `${number(offset + 1)} تا ${number(offset + result.items.length)} از ${number(result.total)}`)}
      </div>
      {result && "items" in result && (
        <>
          <ul className="mt-2 divide-y divide-line">
            {result.items.map(item => (
              <li key={item.id}>
                <AppLink href={item.href}
                  className="flex min-w-0 flex-wrap items-baseline justify-between gap-2 rounded-md py-3 text-sm hover:underline focus-visible:outline-2">
                  <span className="min-w-0 break-words font-medium [overflow-wrap:anywhere]"><bdi>{item.title}</bdi></span>
                  <span className="text-xs">{item.date}</span>
                </AppLink>
              </li>
            ))}
          </ul>
          {(offset > 0 || result.total > 10) && (
            <nav aria-label={title} className="flex flex-wrap justify-between gap-2 pt-3">
              <Button size="sm" type="button" variant="outline" disabled={pending || !offset} onClick={() => void run(Math.max(0, offset - 10))}>
                <ChevronLeft aria-hidden className="rtl:rotate-180" />{say("Previous", "قبلی")}
              </Button>
              <Button size="sm" type="button" variant="outline" disabled={pending || offset + 10 >= result.total || offset >= 100_000}
                onClick={() => void run(offset + 10)}>
                {say("Next", "بعدی")}<ChevronRight aria-hidden className="rtl:rotate-180" />
              </Button>
            </nav>
          )}
        </>
      )}
    </details>
  );
}
