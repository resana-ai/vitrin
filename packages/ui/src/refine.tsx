"use client";

/**
 * Refine one text with AI, next to the field it belongs to. The person picks what to do, sees every
 * changed word, and accepts or drops the proposal. Nothing is replaced before that, and the text
 * they had stays one click away.
 */
import { type ReactNode, useEffect, useId, useLayoutEffect, useRef, useState } from "react";

import { failureReason, readReason, STOP_TEXT, type StopReason } from "./agent-stop";

export type RefineLang = "en" | "fa";
export type RefineAction =
  | "clearer"
  | "shorten"
  | "expand"
  | "formal"
  | "friendly"
  | "fix"
  | "stronger"
  | "inclusive"
  | "translate_fa"
  | "translate_en"
  | "custom";
export type RefineStatus = "ok" | "unchanged" | "off" | "limit" | "busy" | "refused";

export interface RefineResult {
  status: RefineStatus;
  proposal: string | null;
  notes: string[];
  missing: string[];
}

export interface DiffPart {
  kind: "same" | "add" | "drop";
  text: string;
}

const ENDPOINT = "/api/copilot";
const STATUSES: RefineStatus[] = ["ok", "unchanged", "off", "limit", "busy", "refused"];
const MAX_TEXT = 8000;
const MAX_TOKENS = 1200;
const USUAL: RefineAction[] = ["clearer", "shorten", "formal", "fix"];

const TEXT = {
  en: {
    open: "Refine with AI",
    title: "What should change?",
    close: "Close",
    working: "Reading your text",
    ask: "Or say it in your own words",
    run: "Refine",
    accept: "Use this text",
    drop: "Keep mine",
    again: "Try again",
    undo: "Bring back my text",
    used: "The new text is in the field.",
    changed: "What changed",
    missing: "Answering these would make it better",
    note: "Check names and facts before you use it.",
    empty: "Write something first, then refine it.",
    long: "This text is too long to refine in one go. Up to 8,000 characters work.",
    fieldLimit: "The suggestion is longer than this field allows. Your text is unchanged. Try a shorter version.",
    plain: "New text",
    status: {
      unchanged: "Nothing needs changing for this.",
      off: "AI is switched off for this workspace.",
      limit: "The AI allowance for this month is used up.",
      busy: "AI did not answer in time. Your text is unchanged.",
      refused: "AI added facts you did not give, so the proposal was dropped.",
    },
    actions: {
      clearer: "Clearer",
      shorten: "Shorter",
      expand: "Say more",
      formal: "More formal",
      friendly: "Friendlier",
      fix: "Fix mistakes",
      stronger: "Stronger",
      inclusive: "More inclusive",
      translate_fa: "To Persian",
      translate_en: "To English",
      custom: "Your own request",
    },
  },
  fa: {
    open: "بهتر کردن با هوش مصنوعی",
    title: "چه چیزی تغییر کند؟",
    close: "بستن",
    working: "در حال خواندن متن شما",
    ask: "یا با زبان خودتان بگویید",
    run: "بهتر کن",
    accept: "همین متن خوب است",
    drop: "متن خودم بماند",
    again: "تلاش دوباره",
    undo: "برگرداندن متن خودم",
    used: "متن تازه در کادر قرار گرفت.",
    changed: "چه چیزی تغییر کرد",
    missing: "پاسخ به این‌ها متن را بهتر می‌کند",
    note: "پیش از استفاده، نام‌ها و واقعیت‌ها را بررسی کنید.",
    empty: "اول چیزی بنویسید، بعد بهترش کنید.",
    long: "این متن برای یک بار زیادی بلند است. تا ۸٬۰۰۰ کاراکتر می‌شود.",
    fieldLimit: "پیشنهاد از حد مجاز این کادر طولانی‌تر است. متن شما تغییر نکرد. نسخهٔ کوتاه‌تری بخواهید.",
    plain: "متن تازه",
    status: {
      unchanged: "برای این کار چیزی لازم نیست تغییر کند.",
      off: "هوش مصنوعی برای این فضای کاری خاموش است.",
      limit: "سهم هوش مصنوعی این ماه تمام شده است.",
      busy: "هوش مصنوعی به‌موقع پاسخ نداد. متن شما تغییری نکرد.",
      refused: "هوش مصنوعی چیزهایی اضافه کرد که شما نگفته بودید؛ پیشنهاد کنار گذاشته شد.",
    },
    actions: {
      clearer: "روشن‌تر",
      shorten: "کوتاه‌تر",
      expand: "کامل‌تر",
      formal: "رسمی‌تر",
      friendly: "صمیمی‌تر",
      fix: "درست کردن غلط‌ها",
      stronger: "قوی‌تر",
      inclusive: "فراگیرتر",
      translate_fa: "به فارسی",
      translate_en: "به انگلیسی",
      custom: "خواسته‌ی خودتان",
    },
  },
} as const;

/** The changed words between two texts; null when they are too long to compare word by word. */
export function diffWords(before: string, after: string): DiffPart[] | null {
  const a = before.match(/\s+|\S+/g) ?? [];
  const b = after.match(/\s+|\S+/g) ?? [];
  if (a.length > MAX_TOKENS || b.length > MAX_TOKENS) return null;
  const width = b.length + 1;
  const table = new Uint16Array((a.length + 1) * width);
  const at = (i: number, j: number) => table[i * width + j] ?? 0;
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      table[i * width + j] = a[i] === b[j] ? at(i + 1, j + 1) + 1 : Math.max(at(i + 1, j), at(i, j + 1));
    }
  }
  const parts: DiffPart[] = [];
  const push = (kind: DiffPart["kind"], text: string) => {
    const last = parts[parts.length - 1];
    if (last?.kind === kind) last.text += text;
    else parts.push({ kind, text });
  };
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      push("same", a[i] ?? "");
      i += 1;
      j += 1;
    } else if (i < a.length && (j >= b.length || at(i + 1, j) >= at(i, j + 1))) {
      push("drop", a[i] ?? "");
      i += 1;
    } else {
      push("add", b[j] ?? "");
      j += 1;
    }
  }
  return parts;
}

function lines(value: unknown): string[] {
  return (Array.isArray(value) ? value : [])
    .filter((line): line is string => typeof line === "string" && line.trim() !== "")
    .map((line) => line.trim().slice(0, 200))
    .slice(0, 3);
}

export function parseRefine(data: unknown): RefineResult {
  const record = (data && typeof data === "object" ? data : {}) as Record<string, unknown>;
  const known = STATUSES.includes(record.status as RefineStatus) ? (record.status as RefineStatus) : "busy";
  const proposal = typeof record.proposal === "string" && record.proposal.trim() ? record.proposal : null;
  return {
    status: known === "ok" && !proposal ? "busy" : known,
    proposal: known === "ok" ? proposal : null,
    notes: lines(record.notes),
    missing: lines(record.missing),
  };
}

export interface RefineProps {
  product: string;
  surface: string;
  locale: RefineLang;
  /** The text as it stands now. */
  read: () => string;
  /** Put this text in the field. */
  write: (text: string) => void | false | "field-limit" | "field-unavailable";
  /** UTF-16 units, like the target input. A negative value means no limit. */
  maxLength?: number | (() => number);
  /** What the text is for, in a few words: "Summary of a résumé". */
  field?: string;
  /** Facts the model may use, taken from what the person already saved. */
  facts?: Record<string, unknown> | (() => Record<string, unknown>);
  actions?: RefineAction[];
  endpoint?: string;
  children?: ReactNode;
}

type View =
  | { at: "choose"; hint?: string }
  | { at: "busy" }
  | { at: "result"; before: string; result: RefineResult; stop: StopReason | null; previous: boolean }
  | { at: "used"; before: string; accepted: string };

export function RefineText({
  product,
  surface,
  locale,
  read,
  write,
  maxLength,
  field,
  facts,
  actions = USUAL,
  endpoint = ENDPOINT,
  children,
}: RefineProps) {
  const t = TEXT[locale];
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View>({ at: "choose" });
  const [own, setOwn] = useState("");
  const last = useRef<{ action: RefineAction; instruction?: string } | null>(null);
  const call = useRef<AbortController | null>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement>(null);
  const id = useId();

  useEffect(() => () => call.current?.abort(), []);

  // The active button disappears on each transition. Keep Escape available while
  // waiting, then move to the result only if the user is still in this panel.
  const move = (next: View) => {
    if (view.at !== next.at && panel.current?.contains(document.activeElement)) {
      panel.current.focus({ preventScroll: true });
    }
    setView(next);
  };

  // Complete the handoff before another action can replace the focused review.
  useLayoutEffect(() => {
    const area = panel.current;
    if (!area || document.activeElement !== area || view.at === "busy") return;
    const selector = view.at === "result" ? "[data-refine-review]"
      : view.at === "used" ? "[data-refine-undo]"
      : `[data-refine-action="${last.current?.action}"]`;
    area.querySelector<HTMLElement>(selector)?.focus();
  }, [view.at]);

  const replace = (value: string) => {
    const limit = typeof maxLength === "function" ? maxLength() : maxLength;
    if (limit !== undefined && limit >= 0 && value.length > limit) {
      move({ at: "choose", hint: t.fieldLimit });
      return false;
    }
    const outcome = write(value);
    if (outcome === false) return false;
    if (outcome === "field-limit" || outcome === "field-unavailable") {
      move({ at: "choose", hint: outcome === "field-limit" ? t.fieldLimit : STOP_TEXT[locale].changed });
      return false;
    }
    return true;
  };

  const close = () => {
    call.current?.abort();
    setOpen(false);
    setView({ at: "choose" });
    opener.current?.focus();
  };

  const run = async (action: RefineAction, instruction?: string, refresh = false) => {
    const before = read();
    if (!before.trim()) return move({ at: "choose", hint: t.empty });
    if (before.length > MAX_TEXT) return move({ at: "choose", hint: t.long });
    last.current = { action, ...(instruction ? { instruction } : {}) };
    call.current?.abort();
    const mine = new AbortController();
    call.current = mine;
    move({ at: "busy" });
    let data: unknown;
    let http = 0;
    try {
      const known = typeof facts === "function" ? facts() : facts;
      const response = await fetch(`${endpoint}/refine`, {
        method: "POST",
        credentials: "same-origin",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({
          product,
          surface,
          locale,
          text: before,
          action,
          ...(instruction ? { instruction } : {}),
          ...(field ? { field } : {}),
          ...(known ? { facts: known } : {}),
          ...(refresh ? { refresh } : {}),
        }),
        signal: mine.signal,
      });
      http = response.status;
      data = await response.json();
    } catch {
      data = null;
    }
    if (mine.signal.aborted) return;
    const row = data && typeof data === "object" ? (data as Record<string, unknown>) : {};
    const success = http >= 200 && http < 300;
    const explicit = readReason(row.stop_reason) ?? readReason(row.code);
    // Non-success responses can contain diagnostics. Never offer their text for acceptance.
    const result = parseRefine(success && !explicit ? data : null);
    const stop = success
      ? explicit ?? (result.status === "limit" ? "rate_limited" : readReason(result.status))
      : failureReason(http, data);
    const previous = refresh && (stop === "unavailable" || stop === "rate_limited") &&
      view.at === "result" && view.before === before && view.result.proposal ? view.result : null;
    setView({ at: "result", before, result: previous ?? result, stop, previous: Boolean(previous) });
  };

  const again = () => {
    if (last.current) void run(last.current.action, last.current.instruction, true);
  };

  return (
    <div className="rrf" onKeyDown={(event) => {
      if (!open || event.key !== "Escape" || event.nativeEvent.isComposing) return;
      event.preventDefault();
      event.stopPropagation();
      close();
    }}>
      <button
        ref={opener}
        type="button"
        className="rrf-open"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => (open ? close() : setOpen(true))}
      >
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden fill="none" stroke="currentColor" strokeWidth="2">
          <path strokeLinejoin="round" d="M11 3l1.9 5.1L18 10l-5.1 1.9L11 17l-1.9-5.1L4 10l5.1-1.9zM19 16v5M16.5 18.5h5" />
        </svg>
        <span>{children ?? t.open}</span>
      </button>
      {open ? (
        <section
          ref={panel}
          tabIndex={-1}
          id={id}
          className="rrf-panel"
          aria-label={t.title}
        >
          {view.at === "choose" ? (
            <>
              <p className="rrf-title">{t.title}</p>
              <div className="rrf-row">
                {actions
                  .filter((action) => action !== "custom")
                  .map((action) => (
                    <button key={action} data-refine-action={action} type="button" className="rrf-chip" onClick={() => void run(action)}>
                      {t.actions[action]}
                    </button>
                  ))}
              </div>
              <div className="rrf-own">
                <input
                  data-refine-action="custom"
                  value={own}
                  maxLength={300}
                  placeholder={t.ask}
                  aria-label={t.ask}
                  onChange={(event) => setOwn(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
                    event.preventDefault();
                    if (own.trim()) void run("custom", own.trim());
                  }}
                />
                <button
                  type="button"
                  className="rrf-chip"
                  disabled={!own.trim()}
                  onClick={() => void run("custom", own.trim())}
                >
                  {t.run}
                </button>
              </div>
              {view.hint ? (
                <p className="rrf-note" role="status">
                  {view.hint}
                </p>
              ) : null}
            </>
          ) : null}
          {view.at === "busy" ? (
            <p className="rrf-busy" role="status">
              {t.working}
            </p>
          ) : null}
          {view.at === "result" ? (
            <Result
              locale={locale}
              before={view.before}
              result={view.result}
              stop={view.stop}
              previous={view.previous}
              onAccept={(text) => {
                if (read() !== view.before) return move({ at: "choose", hint: STOP_TEXT[locale].changed });
                if (replace(text)) move({ at: "used", before: view.before, accepted: text });
              }}
              onAgain={again}
              onBack={() => move({ at: "choose" })}
            />
          ) : null}
          {view.at === "used" ? (
            <div className="rrf-row">
              <p className="rrf-note" role="status">
                {t.used}
              </p>
              <button
                data-refine-undo
                type="button"
                className="rrf-chip"
                onClick={() => {
                  if (read() !== view.accepted) return move({ at: "choose", hint: STOP_TEXT[locale].changed });
                  if (replace(view.before)) move({ at: "choose" });
                }}
              >
                {t.undo}
              </button>
              <button type="button" className="rrf-chip" onClick={close}>
                {t.close}
              </button>
            </div>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}

function Result({
  locale,
  before,
  result,
  stop,
  previous,
  onAccept,
  onAgain,
  onBack,
}: {
  locale: RefineLang;
  before: string;
  result: RefineResult;
  stop: StopReason | null;
  previous: boolean;
  onAccept: (text: string) => void;
  onAgain: () => void;
  onBack: () => void;
}) {
  const t = TEXT[locale];
  const { proposal } = result;
  const parts = proposal ? diffWords(before, proposal) : null;
  // a translation or a rewrite shares almost nothing: marking every word would only be noise
  const kept = parts?.filter((part) => part.kind === "same").reduce((sum, part) => sum + part.text.trim().length, 0) ?? 0;
  const marked = parts !== null && kept * 4 >= before.trim().length;
  return (
    <div role="status" tabIndex={-1} data-refine-review>
      {stop ? <p className="rrf-note" data-stop={stop}>{STOP_TEXT[locale][stop]}</p> : null}
      {previous ? <p className="rrf-note">{STOP_TEXT[locale].previous}</p> : null}
      {proposal ? (
        <>
          <p className="rrf-title">{t.plain}</p>
          <p className="rrf-text" dir="auto">{proposal}</p>
          {marked ? (
            <details className="rrf-compare">
              <summary>{locale === "fa" ? "مقایسه با متن شما" : "Compare with your text"}</summary>
              <p className="rrf-text" dir="auto">
                {parts.map((part, index) =>
                  part.kind === "same" ? (
                    <span key={index}>{part.text}</span>
                  ) : part.kind === "add" ? (
                    <ins key={index}>{part.text}</ins>
                  ) : (
                    <del key={index}>{part.text}</del>
                  ),
                )}
              </p>
            </details>
          ) : null}
        </>
      ) : (
        result.status !== "busy" || stop === "unavailable"
          ? <p className="rrf-note">{result.status === "ok" ? t.status.busy : t.status[result.status]}</p>
          : null
      )}
      {result.notes.length ? <Lines title={t.changed} items={result.notes} /> : null}
      {result.missing.length ? <Lines title={t.missing} items={result.missing} /> : null}
      <div className="rrf-row">
        {proposal ? (
          <button type="button" className="rrf-chip" data-strong onClick={() => onAccept(proposal)}>
            {t.accept}
          </button>
        ) : null}
        {result.status === "off" || result.status === "limit" ? null : (
          <button type="button" className="rrf-chip" onClick={onAgain}>
            {t.again}
          </button>
        )}
        <button type="button" className="rrf-chip" onClick={onBack}>
          {t.drop}
        </button>
      </div>
      {proposal ? <p className="rrf-note">{t.note}</p> : null}
    </div>
  );
}

function Lines({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="rrf-lines">
      <p className="rrf-title">{title}</p>
      <ul>
        {items.map((item) => (
          <li key={item} dir="auto">
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** For a plain form: refines the field called `target` in the form this is placed in. */
export function RefineFor({ target, ...props }: Omit<RefineProps, "read" | "write"> & { target: string }) {
  const holder = useRef<HTMLDivElement>(null);
  const find = () => {
    const found = holder.current?.closest("form")?.elements.namedItem(target);
    return found instanceof HTMLTextAreaElement || found instanceof HTMLInputElement ? found : null;
  };
  const write = (text: string) => {
    const found = find();
    if (!found || found.matches(":disabled") || found.readOnly) return "field-unavailable" as const;
    if (found.hasAttribute("maxlength") && found.maxLength >= 0 && text.length > found.maxLength) return "field-limit" as const;
    const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(found), "value")?.set;
    if (!setter) return "field-unavailable" as const;
    setter.call(found, text);
    found.dispatchEvent(new Event("input", { bubbles: true }));
  };
  return (
    <div ref={holder}>
      <RefineText {...props} read={() => find()?.value ?? ""} write={write} />
    </div>
  );
}
