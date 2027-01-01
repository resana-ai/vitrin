"use client";

import { contextualPlaybooks, playbooks, reviewUrl } from "./copilot-review";
import {
  type KeyboardEvent,
  type MouseEvent,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

type Lang = "fa" | "en";

/** A page the person can jump to from the menu. */
export interface PaletteLink {
  href: string;
  label: string;
}

interface Option {
  kind: "ask" | "link";
  label: string;
  value: string;
  typed?: boolean;
}

const OPEN = "resana:command-menu";

/** Opens the command menu from anywhere on the page (the top-bar field uses it). */
export function openCommandMenu(): void {
  window.dispatchEvent(new Event(OPEN));
}

function openFromField(event: MouseEvent<HTMLButtonElement>) {
  // A tap does not focus buttons on every browser. Return to this control on Escape.
  event.currentTarget.focus({ preventScroll: true });
  openCommandMenu();
}

const TEXT: Record<Lang, Record<string, string>> = {
  en: {
    title: "Command menu",
    field: "Jump to a page…",
    fieldAsk: "Find a workflow or a page…",
    fieldShort: "Jump to…",
    fieldAskShort: "Find a workflow…",
    askLead: "Copilot",
    suggests: "Copilot suggests",
    brief: "Brief me on this page",
    placeholder: "Type a page name…",
    placeholderAsk: "Workflows or pages…",
    ask: "Review in Resana Copilot",
    goto: "Go to",
    empty: "Nothing matches. Try another word.",
    move: "to move",
    run: "to choose",
    close: "to close",
    clear: "Clear search",
    note: "This only searches. Check the steps before you start in Resana.",
  },
  fa: {
    title: "فهرست فرمان‌ها",
    field: "رفتن به یک صفحه…",
    fieldAsk: "جست‌وجوی کار یا صفحه…",
    fieldShort: "برو به…",
    fieldAskShort: "انتخاب کار…",
    askLead: "دستیار رسانا",
    suggests: "پیشنهاد دستیار",
    brief: "خلاصه‌ی این صفحه",
    placeholder: "نام صفحه را بنویسید…",
    placeholderAsk: "جست‌وجوی کار یا صفحه…",
    ask: "بررسی در دستیار رسانا",
    goto: "برو به",
    empty: "چیزی پیدا نشد. واژه‌ی دیگری را امتحان کنید.",
    move: "جابه‌جایی",
    run: "انتخاب",
    close: "بستن",
    clear: "پاک کردن جست‌وجو",
    note: "اینجا فقط جست‌وجو می‌شود. قبل از شروع در رسانا، مرحله‌ها را ببینید.",
  },
};

const CSS = `
.rcp,.rcp-field,.rcp-compact{--rcp-surface:var(--surface,#fff);--rcp-surface-2:var(--surface-2,var(--raised,#f3f2ef));--rcp-fg:var(--fg,#0b1020);--rcp-muted:var(--muted,#5b6275);--rcp-line:var(--line,rgba(11,16,32,.08));--rcp-line-strong:var(--line-strong,rgba(11,16,32,.14));--rcp-ring:var(--ring,var(--accent,#0284c7));--rcp-ai:var(--product-fg)}
[data-theme="dark"] .rcp,[data-theme="dark"] .rcp-field,[data-theme="dark"] .rcp-compact{--rcp-surface:var(--surface,#12151f);--rcp-surface-2:var(--surface-2,var(--raised,#181c28));--rcp-fg:var(--fg,#f4f2ec);--rcp-muted:var(--muted,#9aa3b8);--rcp-line:var(--line,rgba(255,255,255,.07));--rcp-line-strong:var(--line-strong,rgba(255,255,255,.12));--rcp-ai:var(--product-fg)}
.rcp-field{display:inline-flex;align-items:center;gap:10px;height:36px;width:min(380px,100%);padding-block:0;padding-inline:12px 7px;border-radius:10px;border:1px solid var(--rcp-line);background:var(--rcp-surface-2);color:var(--rcp-muted);font:inherit;font-size:14px;line-height:1;text-align:start;cursor:pointer;transition:border-color .15s ease-out,color .15s ease-out}
:is(.rcp-compact,.rcp-field):disabled{cursor:wait}
.rcp-field:hover{border-color:var(--rcp-line-strong);color:var(--rcp-fg)}
.rcp-field-text{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rcp-field.rcp-ask{height:40px;width:min(560px,100%);border-radius:12px;border:1.5px solid transparent;background:linear-gradient(var(--rcp-surface),var(--rcp-surface)) padding-box,var(--ai-edge) border-box;background-size:100% 100%,200% 100%;animation:ai-flow 8s linear infinite}
@media (prefers-reduced-motion:reduce){.rcp-field.rcp-ask{animation:none}}
.rcp-ask .rcp-field-text{display:flex;align-items:baseline;gap:6px}
.rcp-ask-lead{flex:none;font-weight:600;color:var(--rcp-fg)}
.rcp-ask .ai-ticker{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rcp-strip{display:flex;align-items:center;gap:8px;overflow-x:auto;scrollbar-width:none;padding:8px 16px;border-bottom:1px solid var(--line,rgba(11,16,32,.09))}
.rcp-strip-lead{display:inline-flex;flex:none;align-items:center;gap:6px;font-size:12px;font-weight:600;color:var(--ai-fg,#6d28d9)}
.rcp-chip{display:inline-flex;flex:none;align-items:center;gap:6px;padding:4px 10px;border-radius:8px;border:1px solid var(--line,rgba(11,16,32,.09));background:var(--surface,#fff);color:color-mix(in oklab,var(--fg,#0b1020) 80%,transparent);font:inherit;font-size:12px;line-height:1.5;text-decoration:none;white-space:nowrap;cursor:pointer;transition:border-color .15s,color .15s,translate .15s}
.rcp-chip-ai{border-color:transparent;background:linear-gradient(var(--surface,#fff),var(--surface,#fff)) padding-box,var(--ai-edge) border-box;color:var(--fg,#0b1020);font-weight:600}
.rcp-chip-ai .rcp-spark{width:13px;height:13px}
.rcp-chip:hover{border-color:color-mix(in oklab,var(--product-fg) 50%,transparent);color:var(--fg,#0b1020);translate:0 -1px}
.rcp-chip:focus-visible{outline:2px solid var(--ring,#0284c7);outline-offset:2px}
@media (min-width:640px){.rcp-strip{padding-inline:24px}}
@media (min-width:1024px){.rcp-strip{padding-inline:32px}}
.rcp-compact{display:none;width:40px;height:40px;flex:none;align-items:center;justify-content:center;padding:0;border:0;border-radius:10px;background:transparent;color:var(--rcp-muted);cursor:pointer;transition:background-color .15s ease-out,color .15s ease-out}
.rcp-compact:hover{background:var(--rcp-surface-2);color:var(--rcp-fg)}
.rcp-field:focus-visible,.rcp-compact:focus-visible{outline:2px solid var(--rcp-ring);outline-offset:2px}
.rcp-spark{width:16px;height:16px;flex:none;color:var(--rcp-ai)}
.rcp-glyph{width:16px;height:16px;flex:none}
.rcp-compact .rcp-spark,.rcp-compact .rcp-glyph{width:20px;height:20px}
.rcp-kbd{display:inline-flex;align-items:center;height:22px;padding:0 6px;border-radius:6px;border:1px solid var(--rcp-line);background:var(--rcp-surface);color:var(--rcp-muted);font:inherit;font-size:11px;font-weight:500;white-space:nowrap;direction:ltr;unicode-bidi:isolate}
.rcp-scrim{position:fixed;inset:0;z-index:70;display:grid;grid-template-columns:minmax(0,1fr);place-items:start center;padding:clamp(12px,12dvh,112px) 16px 12px;background:rgba(0,0,0,.42);animation:rcp-fade .16s ease-out both}
.rcp-panel{display:flex;flex-direction:column;min-width:0;width:min(640px,100%);max-height:calc(100dvh - clamp(12px,12dvh,112px) - 24px);overflow:hidden;border-radius:14px;border:1px solid var(--rcp-line-strong);background:var(--rcp-surface);color:var(--rcp-fg);box-shadow:0 0 0 1px rgba(11,16,32,.04),0 24px 64px -16px rgba(11,16,32,.35);animation:rcp-pop .16s ease-out both}
.rcp-dismiss,.rcp-clear{display:grid;place-items:center;flex:none;width:44px;height:44px;color:var(--rcp-muted);cursor:pointer;border:0;border-radius:10px;background:transparent}
.rcp-dismiss:hover,.rcp-clear:hover{color:var(--rcp-fg);background:var(--rcp-surface-2)}
.rcp-dismiss:focus-visible,.rcp-clear:focus-visible{outline:2px solid var(--rcp-ring);outline-offset:1px}
.rcp-input-row{display:flex;align-items:center;flex:none;gap:4px;padding:6px 10px;padding-inline-start:16px;border-bottom:1px solid var(--rcp-line)}
.rcp-input-row:has(.rcp-input:focus-visible){box-shadow:inset 0 -2px var(--rcp-fg)}
.rcp-input{flex:1;min-width:0;min-height:44px;padding-inline:6px;border:0;outline:0;background:transparent;color:inherit;font:inherit;font-size:16px;line-height:1.6}
.rcp-input::placeholder{color:var(--rcp-muted)}
.rcp-body{min-height:0;max-height:min(56dvh,440px);overflow-y:auto;overscroll-behavior:contain;padding-bottom:8px}
.rcp-label{margin:0;padding:12px 16px 6px;font-size:12px;font-weight:600;color:var(--rcp-muted)}
.rcp-list{list-style:none;margin:0;padding:0 8px}
.rcp-option{display:flex;min-height:44px;align-items:center;gap:12px;width:100%;padding:9px 10px;border:0;border-radius:8px;background:transparent;color:inherit;font:inherit;font-size:14px;line-height:1.6;text-align:start;cursor:pointer}
.rcp-option[aria-selected="true"]{background:var(--rcp-surface-2)}
.rcp-option .rcp-icon{width:16px;height:16px;flex:none;color:var(--rcp-muted)}
.rcp-option[data-kind="ask"][aria-selected="true"] .rcp-icon{color:var(--rcp-ai)}
.rcp-panel[dir="rtl"] .rcp-option[data-kind="link"] .rcp-icon{transform:scaleX(-1)}
.rcp-option .rcp-text{flex:1;min-width:0;overflow-wrap:anywhere}
.rcp-option .rcp-enter{visibility:hidden;color:var(--rcp-muted);font-size:12px}
.rcp-option[aria-selected="true"] .rcp-enter{visibility:visible}
.rcp-empty{margin:0;padding:22px 16px 14px;color:var(--rcp-muted);font-size:14px;text-align:center}
.rcp-foot{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;padding:10px 16px;border-top:1px solid var(--rcp-line);color:var(--rcp-muted);font-size:12px}
.rcp-foot span{display:inline-flex;align-items:center;gap:6px;flex:none;white-space:nowrap}
.rcp-foot .rcp-kbd{background:var(--rcp-surface-2)}
.rcp-foot .rcp-note{display:block;flex:1 1 100%;min-width:0;white-space:normal;line-height:1.6;overflow-wrap:anywhere}
.rcp-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
@keyframes rcp-fade{from{opacity:0}}
@keyframes rcp-pop{from{opacity:0;transform:scale(.98)}}
@media (max-width:639px){.rcp-compact{display:inline-flex}.rcp-foot span:not(.rcp-note){display:none}.rcp-foot:not(:has(.rcp-note)){display:none}}
@media (max-height:400px){.rcp-scrim{padding-block:8px}.rcp-panel{max-height:calc(100dvh - 16px)}.rcp-foot{display:none}}
@media (prefers-reduced-motion:reduce){.rcp-scrim,.rcp-panel{animation:none}.rcp-field,.rcp-compact{transition:none}}
`;

function Glyph({ className, d }: { className: string; d: string[] }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.55"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {d.map((path) => (
        <path key={path} d={path} />
      ))}
    </svg>
  );
}

const SPARK = [
  "M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z",
  "M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z",
];
const SEARCH = ["M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z", "M21 21l-4.3-4.3"];
const PAGE = ["M5 12h14", "M13 6l6 6-6 6"];

const still = () => () => {};

/** "⌘K" on Apple keyboards and "Ctrl K" everywhere else, without a hydration mismatch. */
function useShortcut(): string {
  return useSyncExternalStore(
    still,
    () => (/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘K" : "Ctrl K"),
    () => "⌘K",
  );
}

/** The name Copilot goes by in the navigation. */
export function copilotLabel(locale: string): string {
  return locale === "fa" ? "دستیار رسانا" : "Resana Copilot";
}

export function CommandField({
  locale,
  copilot,
  compact = false,
  short = false,
  product,
  pathname,
}: {
  locale: string;
  copilot: boolean;
  compact?: boolean;
  short?: boolean;
  /** With a product, cycle through supported read workflows. */
  product?: string;
  pathname?: string;
}) {
  const lang: Lang = locale === "fa" ? "fa" : "en";
  const text = TEXT[lang];
  const shortcut = useShortcut();
  const ready = useSyncExternalStore(still, () => true, () => false);
  const label = copilot ? text.fieldAsk : text.field;
  const shown = short ? (copilot ? text.fieldAskShort : text.fieldShort) : label;
  const icon = copilot ? (
    <Glyph className="rcp-spark ai-spark" d={SPARK} />
  ) : (
    <Glyph className="rcp-glyph" d={SEARCH} />
  );
  const prompts = copilot && product && !short ? contextualPlaybooks(pathname).map((item) => item[lang]) : [];
  const [tick, setTick] = useState(0);
  const cycling = prompts.length > 1;

  useEffect(() => {
    if (!cycling) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer: number | undefined;
    function update() {
      window.clearInterval(timer);
      if (!motion.matches) timer = window.setInterval(() => setTick((value) => value + 1), 4200);
    }
    update();
    motion.addEventListener("change", update);
    return () => {
      motion.removeEventListener("change", update);
      window.clearInterval(timer);
    };
  }, [cycling]);

  if (compact) {
    return (
      <button type="button" className="rcp-compact" disabled={!ready} onClick={openFromField} aria-haspopup="dialog" aria-label={label}>
        <Glyph className="rcp-glyph" d={SEARCH} />
      </button>
    );
  }
  if (prompts.length) {
    return (
      <button
        type="button"
        className="rcp-field rcp-ask"
        disabled={!ready}
        onClick={openFromField}
        aria-haspopup="dialog"
        aria-label={label}
      >
        {icon}
        <span className="rcp-field-text">
          <span className="rcp-ask-lead">{text.askLead}</span>
          <span key={tick} className="ai-ticker" aria-hidden="true">
            {prompts[tick % prompts.length]}
          </span>
        </span>
        <kbd className="rcp-kbd">{shortcut}</kbd>
      </button>
    );
  }
  return (
    <button type="button" className="rcp-field" disabled={!ready} onClick={openFromField} aria-haspopup="dialog" aria-label={label}>
      {icon}
      <span className="rcp-field-text">{shown}</span>
      <kbd className="rcp-kbd">{shortcut}</kbd>
    </button>
  );
}

// Match common Persian keyboard variants, spacing and unaccented English.
function lookup(value: string) {
  return value.normalize("NFKD").toLowerCase()
    .replace(/\p{M}/gu, "")
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[ـ\s\u200c\u200d]+/gu, "");
}

/** Search locally. Only a named playbook and a verified workspace can open Core. */
export function CommandPalette({
  url,
  org,
  locale,
  links = [],
  pathname,
  onNavigate,
  nonce,
}: {
  url?: string | null;
  org?: string | null;
  product: string;
  locale: string;
  /** The page the person is on, so the questions offered fit it. */
  pathname?: string;
  links?: PaletteLink[];
  onNavigate?: (href: string) => void;
  nonce?: string;
}) {
  const lang: Lang = locale === "fa" ? "fa" : "en";
  const rtl = lang === "fa";
  const text = TEXT[lang];
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const clear = useRef<HTMLButtonElement>(null);
  const dismiss = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const titleId = useId();
  const listId = useId();
  const noteId = useId();
  const canReview = Boolean(url && org);
  const typed = query.trim();

  const groups = useMemo(() => {
    const needle = lookup(typed);
    if (typed && !needle) return [];
    const seen = new Set<string>();
    const pages: Option[] = links
      .filter((link) => !seen.has(link.href) && seen.add(link.href))
      .filter((link) => !needle || lookup(link.label).includes(needle))
      .slice(0, typed ? 6 : 9)
      .map((link) => ({ kind: "link", label: link.label, value: link.href }));
    // Free text stays in this tab. Only an explicit named workflow may open Copilot.
    const asks: Option[] = !url || !org
      ? []
      : contextualPlaybooks(pathname)
          .filter((item) => lookup(item[lang]).includes(needle))
          .map((item) => ({ kind: "ask", label: item[lang], value: item.id }));
    const ordered = typed
      ? [
          { key: "goto", label: text.goto, items: pages },
          { key: "ask", label: text.ask, items: asks },
        ]
      : [
          { key: "ask", label: text.ask, items: asks },
          { key: "goto", label: text.goto, items: pages },
        ];
    let offset = 0;
    return ordered
      .filter((group) => group.items.length > 0)
      .map((group) => {
        const placed = { ...group, offset };
        offset += group.items.length;
        return placed;
      });
  }, [links, url, org, lang, typed, text, pathname]);
  const options = useMemo(() => groups.flatMap((group) => group.items), [groups]);

  const close = useCallback(() => {
    setOpen(false);
    setQuery("");
    opener.current?.focus();
    opener.current = null;
  }, []);

  const show = useCallback(() => {
    // Respect the currently focused modal, menu or drawer, including the task chooser.
    if (document.activeElement?.closest('[role="dialog"],[role="alertdialog"],[role="menu"],dialog[open]')) return;
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setActive(0);
    setOpen(true);
  }, []);

  const choose = useCallback(
    (option: Option | undefined) => {
      if (!option) return;
      if (option.kind === "ask" && url && org) {
        const plan = playbooks.find((item) => item.id === option.value);
        if (plan) window.open(reviewUrl({ url, org }, lang, plan), "_blank", "noopener,noreferrer");
      } else if (option.kind === "link") {
        if (onNavigate) onNavigate(option.value);
        else window.location.assign(option.value);
      }
      close();
    },
    [url, org, lang, onNavigate, close],
  );

  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || event.keyCode === 229) return;
      // A Persian keyboard sends "ن" from the physical K key. Ignore AltGr combinations.
      if ((event.metaKey || event.ctrlKey) && !event.altKey && (event.key.toLowerCase() === "k" || event.code === "KeyK")) {
        event.preventDefault();
        if (event.repeat) return;
        if (open) close();
        else show();
      } else if (event.key === "Escape" && open) {
        close();
      }
    };
    // Back and Forward replace the page under this persistent workspace.
    // Leave focus to the destination instead of refocusing the previous record.
    const onHistory = () => {
      opener.current = null;
      close();
    };
    if (open) window.addEventListener("popstate", onHistory);
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN, show);
    return () => {
      window.removeEventListener("popstate", onHistory);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN, show);
    };
  }, [open, close, show]);

  useEffect(() => {
    if (open) input.current?.focus();
  }, [open]);

  useEffect(() => {
    if (open) document.getElementById(`${listId}-${active}`)?.scrollIntoView?.({ block: "nearest" });
  }, [open, active, listId, typed]);

  const onInputKey = (event: KeyboardEvent<HTMLInputElement>) => {
    // Enter may be accepting an input-method suggestion, not choosing a task.
    if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
    if (event.key === "ArrowDown" && options.length) {
      event.preventDefault();
      setActive((index) => (index + 1) % options.length);
    } else if (event.key === "ArrowUp" && options.length) {
      event.preventDefault();
      setActive((index) => (index - 1 + options.length) % options.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      choose(options[Math.min(active, options.length - 1)]);
    } else if (event.key === "Tab") {
      event.preventDefault();
      (event.shiftKey ? dismiss.current : clear.current ?? dismiss.current)?.focus();
    }
  };

  return (
    <div className="rcp">
      <style nonce={nonce}>{CSS}</style>
      {open ? (
        <div
          className="rcp-scrim"
          role="presentation"
          onMouseDown={(event) => {
            // A click on plain text or the scrim otherwise moves focus to the
            // document, outside our Tab loop or away from the restored trigger.
            if (event.target instanceof Element && event.target.closest("input, button")) return;
            event.preventDefault();
            if (event.target === event.currentTarget) close();
          }}
        >
          <div
            className="rcp-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            dir={rtl ? "rtl" : "ltr"}
          >
            <h2 id={titleId} className="rcp-sr">
              {text.title}
            </h2>
            <div className="rcp-input-row">
              {canReview ? <Glyph className="rcp-spark" d={SPARK} /> : <Glyph className="rcp-glyph" d={SEARCH} />}
              <input
                ref={input}
                className="rcp-input"
                role="combobox"
                aria-expanded="true"
                aria-autocomplete="list"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setActive(0);
                }}
                onKeyDown={onInputKey}
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                placeholder={canReview ? text.placeholderAsk : text.placeholder}
                aria-label={canReview ? text.placeholderAsk : text.placeholder}
                aria-describedby={canReview ? noteId : undefined}
                aria-controls={listId}
                aria-activedescendant={options.length ? `${listId}-${active}` : undefined}
                maxLength={2000}
                dir="auto"
              />
              {query && (
                <button
                  ref={clear}
                  type="button"
                  className="rcp-clear"
                  aria-label={text.clear}
                  title={text.clear}
                  onClick={() => {
                    setQuery("");
                    setActive(0);
                    input.current?.focus();
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Tab") {
                      event.preventDefault();
                      (event.shiftKey ? input.current : dismiss.current)?.focus();
                    }
                  }}
                >
                  <Glyph className="rcp-glyph" d={["M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0", "M9 9l6 6m0-6-6 6"]} />
                </button>
              )}
              <button
                type="button"
                ref={dismiss}
                className="rcp-dismiss"
                aria-label={rtl ? "بستن جست‌وجو" : "Close search"}
                onClick={close}
                onKeyDown={(event) => {
                  if (event.key === "Tab") {
                    event.preventDefault();
                    (event.shiftKey && clear.current ? clear.current : input.current)?.focus();
                  }
                }}
              >
                <Glyph className="rcp-glyph" d={["M6 6L18 18M18 6L6 18"]} />
              </button>
            </div>
            <div className="rcp-body" id={listId} role="listbox" aria-label={text.title}>
              {options.length === 0 ? <p className="rcp-empty" role="status">{text.empty}</p> : null}
              {groups.map((group) => (
                <div key={group.key} role="group" aria-label={group.label}>
                  <p className="rcp-label" aria-hidden="true">
                    {group.label}
                  </p>
                  <ul className="rcp-list" role="presentation">
                    {group.items.map((option, position) => {
                      const index = group.offset + position;
                      return (
                        <li key={`${option.kind}-${option.value}`} role="presentation">
                          <button
                            type="button"
                            role="option"
                            tabIndex={-1}
                            id={`${listId}-${index}`}
                            aria-selected={index === active}
                            data-kind={option.kind}
                            className="rcp-option"
                            onMouseEnter={() => setActive(index)}
                            onClick={() => choose(option)}
                          >
                            <Glyph className="rcp-icon" d={option.kind === "ask" ? SPARK : PAGE} />
                            <span className="rcp-text" dir="auto">
                              {option.label}
                            </span>
                            <span className="rcp-enter" aria-hidden="true">
                              ↵
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
            <div className="rcp-foot">
              <span>
                <kbd className="rcp-kbd">↑↓</kbd>
                {text.move}
              </span>
              <span>
                <kbd className="rcp-kbd">↵</kbd>
                {text.run}
              </span>
              <span>
                <kbd className="rcp-kbd">Esc</kbd>
                {text.close}
              </span>
              {canReview ? <span id={noteId} className="rcp-note">{text.note}</span> : null}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
