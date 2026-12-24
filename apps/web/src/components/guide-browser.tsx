"use client";

import { ManualLinks } from "./manual-links";
import { ArrowLeft, BookOpenText, ChevronDown, LibraryBig, Plug, Search, X } from "lucide-react";
import { type Device, deviceScene } from "@resana/ui/iso/devices";
import { renderScene, VIEW } from "@resana/ui/iso/engine";
import { useLocale } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import { IsoPicture } from "@resana/ui/iso/picture";
import { features } from "@/lib/features";
import { chapters } from "./feature-chapters";

/** What each guide is about, drawn as its own small device. */
function GuideTile({ device }: { device: Device }) {
  return <svg aria-hidden className="iso-scene guide-tile" viewBox={`0 0 ${VIEW[0]} ${VIEW[1]}`} dangerouslySetInnerHTML={{ __html: renderScene(deviceScene([device])) }} />;
}

/** A linked set of steps in the guide. Every button has a text equivalent below. */
function GuideScene({ items, selected, select, fa }: {
  items: readonly { device: Device; label: string }[];
  selected: number;
  select: (index: number, trigger: HTMLElement | null) => void;
  fa: boolean;
}) {
  const start = Math.min(3 * Math.floor(selected / 3), Math.max(0, items.length - 3));
  const stations = useMemo(() => items.slice(start, start + 3).map((item, offset) => ({
    ...item, index: start + offset, id: String(start + offset),
  })), [items, start]);
  const scene = useMemo(() => deviceScene(stations), [stations]);
  return (
    <IsoPicture scene={scene} active={String(selected)} onPress={(id) => {
      const target = stations.find((station) => station.id === id);
      if (target) select(target.index, document.getElementById(`topic-${target.index}`));
    }} className="guide-map">
      {stations.map(({ id, index, label }) => (
        <button
          key={id} type="button" className="iso-pin" data-pin={id}
          aria-label={`${(index + 1).toLocaleString(fa ? "fa-IR" : "en")} · ${fa ? "نمایش راهنمای " : "Show guide for "}${label}`}
          aria-controls="instructions" title={label}
          onClick={(event) => select(index, event.currentTarget)} aria-pressed={selected === index}
        >
          {(index + 1).toLocaleString(fa ? "fa-IR" : "en")}
        </button>
      ))}
    </IsoPicture>
  );
}

const normalize = (s: string) => s.trim().toLowerCase().replaceAll("ي", "ی").replaceAll("ك", "ک").replaceAll("‌", " ");

export function GuideBrowser({ title, description }: { title: string; description: string }) {
  const fa = useLocale() === "fa";
  const items = useMemo(() => features(fa), [fa]);
  const [selection, setSelection] = useState<{ index: number; trigger: HTMLElement | null }>({ index: 0, trigger: null });
  const selected = selection.index;
  const instructions = useRef<HTMLElement>(null);
  const select = (index: number, trigger: HTMLElement | null) => setSelection({ index, trigger });
  // Read the newly selected instructions before the action link. Escape returns
  // to the search, numbered pin or text equivalent that opened this guide.
  useEffect(() => {
    if (!selection.trigger) return;
    instructions.current?.focus({ preventScroll: true });
    instructions.current?.scrollIntoView?.({ block: "nearest", behavior: "instant" });
  }, [selection]);
  const [query, setQuery] = useState("");
  const lang = fa ? "fa" : "en";
  const reference = "/reference/index.html?lang=" + lang;
  const handbook = reference + "&section=handbook";
  const guides = query ? chapters.filter((chapter) => normalize(chapter[lang]).includes(normalize(query))) : [];
  const field = useRef<HTMLInputElement>(null);
  const current = items[selected] ?? items[0];
  const matches = items
    .map((item, index) => ({ ...item, index }))
    .filter((item) => normalize(item.label + " " + item.instructions).includes(normalize(query)));

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (event.defaultPrevented || event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey || event.isComposing) return;
      if (event.target instanceof HTMLElement && event.target.closest('input,textarea,select,[contenteditable],[role="dialog"],[role="menu"]'))
        return;
      event.preventDefault();
      field.current?.focus();
    }
    document.addEventListener("keydown", shortcut);
    return () => document.removeEventListener("keydown", shortcut);
  }, []);

  const search = fa ? "جست‌وجو در راهنما" : "Search guides";
  const group = fa ? "راهنمای امکانات" : "Feature guides";
  return (
    <div className="guide-browser">
      <aside>
        <div className="guide-search">
          <Search aria-hidden className="size-4 shrink-0" />
          <input
            ref={field}
            value={query}
            type="search"
            aria-label={search}
            placeholder={search}
            aria-keyshortcuts="/"
            autoComplete="off"
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.nativeEvent.isComposing) return;
              if (event.key === "Escape") setQuery("");
              if (event.key === "Enter" && !matches[0] && guides[0]) {
                window.location.assign(handbook + "&item=" + encodeURIComponent(guides[0].id));
              }
              if (event.key === "Enter" && matches[0]) {
                event.preventDefault();
                select(matches[0].index, event.currentTarget);
              }
            }}
          />
          {query ? (
            <button
              aria-label={fa ? "پاک کردن" : "Clear"}
              onClick={() => {
                setQuery("");
                field.current?.focus();
              }}
            >
              <X className="size-4" />
            </button>
          ) : (
            <kbd dir="ltr">/</kbd>
          )}
        </div>
        <nav aria-label={group}>
          {!query && (
            <details open>
              <summary>
                {fa ? "شروع کار" : "Getting started"}
                <ChevronDown aria-hidden />
              </summary>
              <a href="#intro">
                <BookOpenText aria-hidden />
                {fa ? "معرفی محصول" : "Overview"}
              </a>
              <a href="#resource-map">
                <LibraryBig className="shrink-0" aria-hidden />
                {fa ? "راهنما، کارهای دستیار و API" : "Guides, AI workflows and API"}
              </a>
              <a href={reference + "&section=events"}>
                <Plug className="shrink-0" aria-hidden />
                {fa ? "اتصال‌ها" : "Integrations"}
              </a>
            </details>
          )}
          <details open key={query ? "results" : "list"}>
            <summary>
              {query ? (fa ? "نتایج جست‌وجو" : "Results") : group}
              <ChevronDown aria-hidden />
            </summary>
            {matches.map(({ href, Icon, label, index }) => (
              <a
                key={href}
                href="#guide-steps"
                aria-current={index === selected ? "step" : undefined}
                onClick={(event) => {
                  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
                  event.preventDefault();
                  select(index, event.currentTarget);
                }}
              >
                <Icon aria-hidden />
                {label}
              </a>
            ))}
            {guides.map((chapter) => (
              <a key={chapter.id} href={handbook + "&item=" + encodeURIComponent(chapter.id)}>
                <LibraryBig className="shrink-0" aria-hidden />
                {chapter[lang]}
              </a>
            ))}
            {!matches.length && !guides.length && (
              <p role="status">{fa ? "راهنمایی پیدا نشد." : "No matching guide."}</p>
            )}
          </details>
        </nav>
      </aside>
      <div className="min-w-0">
        <section id="intro" className="guide-head">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-product-fg">
              <BookOpenText aria-hidden className="size-5" />
              {group}
            </div>
            <h1>{title}</h1>
            <p>{description}</p>
          </div>
          <GuideScene items={items} selected={selected} select={select} fa={fa} />
        </section>
        <ManualLinks fa={fa} />
        <section id="guide-steps" aria-label={group}>
          <div className="guide-tiles">
            {items.map(({ device, label, href }, i) => (
              <button
                key={href}
                type="button"
                id={`topic-${i}`}
                aria-pressed={selected === i}
                aria-controls="instructions"
                onClick={(event) => select(i, event.currentTarget)}
              >
                <GuideTile device={device} />
                {label}
              </button>
            ))}
          </div>
          <article
            id="instructions"
            tabIndex={-1}
            ref={instructions}
            aria-labelledby="guide-topic-title"
            aria-describedby="guide-description"
            onKeyDown={(event) => {
              if (event.key === "Escape" && selection.trigger?.isConnected) {
                event.preventDefault();
                selection.trigger.focus();
              }
            }}
          >
            <h2 id="guide-topic-title">
              <current.Icon aria-hidden />
              {current.label}
            </h2>
            <p id="guide-description">{current.instructions}</p>
            <Link className="product-step" href={current.href}>
              {current.label}
              <ArrowLeft aria-hidden className="size-4 ltr:rotate-180" />
            </Link>
          </article>
        </section>
      </div>
    </div>
  );
}
