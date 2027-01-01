"use client";

import { Alert } from "@resana/ui/alert";
import { Button } from "@resana/ui/button";
import { Card } from "@resana/ui/card";
import { Field } from "@resana/ui/field";
import { Input, Textarea } from "@resana/ui/input";
import { RefineText } from "@resana/ui/refine";
import { SectionTitle } from "@resana/ui/section-title";
import { Segmented } from "@resana/ui/segmented";
import { NativeSelect } from "@resana/ui/select";
import { toast } from "@resana/ui/toast";
import {
  ArrowDown,
  ArrowUp,
  Award,
  BadgeCheck,
  BookOpen,
  Briefcase,
  Eye,
  EyeOff,
  FolderKanban,
  GraduationCap,
  Hash,
  HeartHandshake,
  Languages,
  ListChecks,
  ListPlus,
  type LucideIcon,
  MessageSquareText,
  Newspaper,
  Palette,
  PenLine,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  UserRound,
  Users,
  Wrench,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { type ReactNode, useCallback, useEffect, useLayoutEffect, useRef, useState, useTransition } from "react";
import { useDebounced } from "@/components/action-form";
import { answerQuestion, rewriteLine, saveResume, translateText } from "@/lib/mutations";
import { changes, type Content, groundsOf, type Highlight, highlights, type Item, type Lang, isPersian, type ListName, moved, noText, own, type OwnSection, type Path, relined, rows, untranslated, withText, withTextAt } from "@/lib/resume";
import type { Rewrite } from "@/lib/types";
import { Check as CheckPanel } from "./check";
import { DesignPanel } from "./design-panel";
import { Offer } from "./offer";
import { PreviewPanel, usePreview } from "./preview";
import { Questions } from "./questions";
import { Shorter } from "./shorter";

type SaveState = "saved" | "saving" | "failed" | "conflict";
type Change = (change: (content: Content) => Content) => void;

/** Restore keyboard focus when the control it was on disappears. A person
 * who has moved to another field while waiting should keep typing there. */
function useReviewFocus(phase: "request" | "question" | "review", pending: boolean) {
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const previous = useRef({ phase, pending });
  useLayoutEffect(() => {
    const last = previous.current;
    previous.current = { phase, pending };
    if (pending || (!last.pending && last.phase === phase) || document.activeElement !== document.body) return;
    const next = phase === "request"
      ? trigger.current
      : panel.current?.querySelector<HTMLElement>("textarea:enabled,input:enabled,button:enabled");
    next?.focus();
  }, [phase, pending]);
  return { trigger, panel };
}

/** Asks for the other language's text and puts it in the box; the person reads and edits it there. */
function Translate({ from, to, onText }: { from: string; to: Lang; onText: (text: string) => void }) {
  const t = useTranslations("editor");
  const [offer, setOffer] = useState<string | null>(null);
  const [problem, setProblem] = useState("");
  const [pending, start] = useTransition();
  const { trigger, panel } = useReviewFocus(offer === null ? "request" : "review", pending);
  if (offer !== null) {
    return (
      <Offer
        reviewRef={panel}
        title={t("translation")}
        before={from}
        text={offer}
        onAccept={(text) => {
          onText(text);
          setOffer(null);
        }}
        onReject={() => setOffer(null)}
      />
    );
  }
  return (
    <div className="grid min-w-0 gap-1">
      <Button
        ref={trigger}
        variant="ghost"
        size="sm"
        className="justify-self-start"
        loading={pending}
        aria-label={pending ? t("writing") : undefined}
        onClick={() =>
          start(async () => {
            setProblem("");
            const result = await translateText(from, to).catch(() => null);
            if (!result?.ok) setProblem(result?.error.title || t("noSuggestion"));
            else if (!result.data?.translated_text?.trim()) setProblem(t("noSuggestion"));
            else setOffer(result.data.translated_text);
          })
        }
      >
        <Languages aria-hidden /> {problem ? t("retryTranslation") : to === "fa" ? t("toFa") : t("toEn")}
      </Button>
      {pending ? <p role="status" className="text-sm text-muted">{t("writing")}</p> : null}
      {problem && !pending ? <p role="alert" className="text-sm font-medium">{problem}</p> : null}
    </div>
  );
}

/** Goes through what is written in the other language only. Each translation enters the résumé when the person accepts it. */
function TranslateRest({ content, lang, change }: { content: Content; lang: Lang; change: Change }) {
  const t = useTranslations("editor");
  const [passed, setPassed] = useState<string[]>([]);
  const [draft, setOffer] = useState<{ path: Path; before: string; text: string } | null>(null);
  const [pending, start] = useTransition();
  const all = untranslated(content, lang);
  const place = (path: Path) => `${lang}/${path.join("/")}`;
  const offer = draft && all.some(({ path, text }) => place(path) === place(draft.path) && text === draft.before) ? draft : null;
  const ask = (skip: string[]) =>
    start(async () => {
      const next = all.find(({ path }) => !skip.includes(place(path)) && !(offer && place(offer.path) === place(path)));
      setOffer(null);
      if (!next) return;
      // names of tools ("Figma") are the same in both languages
      if (lang === "en" && !isPersian(next.text)) return setOffer({ path: next.path, before: next.text, text: next.text });
      const result = await translateText(next.text, lang).catch(() => null);
      if (!result?.ok) {
        toast({ title: result?.error.title || t("noSuggestion"), description: result?.error.detail ?? undefined, tone: "danger" });
      } else if (!result.data?.translated_text?.trim()) {
        toast({ title: t("noSuggestion"), tone: "danger" });
      } else {
        setOffer({ path: next.path, before: next.text, text: result.data.translated_text });
      }
    });
  if (!all.length) return null;
  const left = all.filter(({ path }) => !passed.includes(place(path)));
  return (
    <Card className="grid gap-3 p-5" data-untranslated={all.length}>
      <h2 className="font-semibold">{noText(content, lang) ? t(`noText.${lang}`) : t("left", { n: all.length })}</h2>
      {offer ? (
        <>
          <Offer
            key={place(offer.path)}
            title={t("translation")}
            before={offer.before}
            text={offer.text}
            onAccept={(text) => {
              change((c) => withTextAt(c, offer.path, lang, text));
              ask(passed);
            }}
            onReject={() => {
              const skip = [...passed, place(offer.path)];
              setPassed(skip);
              ask(skip);
            }}
          />
          <Button variant="ghost" size="sm" className="justify-self-start" onClick={() => setOffer(null)}>
            {t("stopTranslate")}
          </Button>
        </>
      ) : left.length ? (
        <Button className="justify-self-start" loading={pending} onClick={() => ask(passed)}>
          <Languages aria-hidden /> {t("translateRest")}
        </Button>
      ) : (
        <p className="text-sm text-muted">{t("skipped")}</p>
      )}
    </Card>
  );
}

function TextBox({ label, value, lang, onChange, area, tools = true, required }: { label: string; value: unknown; lang: Lang; onChange: (value: unknown) => void; area?: boolean; tools?: boolean; required?: boolean }) {
  const other: Lang = lang === "fa" ? "en" : "fa";
  const here = own(value, lang);
  const there = own(value, other);
  const written = {
    dir: lang === "fa" ? "rtl" : "ltr",
    lang,
    value: here,
    onChange: (event: { target: { value: string } }) => onChange(withText(value, lang, event.target.value)),
  };
  return (
    <div className="grid content-start gap-1">
      <Field label={label} required={required}>
        {area ? <Textarea {...written} /> : <Input {...written} />}
      </Field>
      {tools && !here && there ? <Translate key={lang + there} from={there} to={lang} onText={(text) => onChange(withText(value, lang, text))} /> : null}
    </div>
  );
}

function PlainBox({ label, value, onChange, hint, type }: { label: string; value: unknown; onChange: (value: string) => void; hint?: string; type?: string }) {
  return (
    <Field label={label} hint={hint}>
      <Input ltr type={type} value={typeof value === "string" ? value : ""} onChange={(event) => onChange(event.target.value)} />
    </Field>
  );
}

type LineProps = { resumeId: string; path: string; value: Highlight; lang: Lang; onChange: (value: Highlight) => void; onRemove: () => void; onMove: (by: -1 | 1) => void; label: string };

/** Keep focus on the sentence while invalidating a draft for a changed or reordered source. */
function Line(props: LineProps) {
  const { value, lang, label, onChange, path } = props;
  return (
    <li className="grid gap-2">
      <Textarea
        dir={lang === "fa" ? "rtl" : "ltr"} lang={lang} rows={2} aria-label={label}
        value={own(value.text, lang)}
        onChange={(event) => onChange({ ...value, text: withText(value.text, lang, event.target.value) })}
      />
      <LineActions key={JSON.stringify([lang, path, value.text])} {...props} />
    </li>
  );
}

function LineActions({ resumeId, path, value, lang, onChange, onRemove, onMove, label }: LineProps) {
  const t = useTranslations("editor");
  const questions = useTranslations("questions");
  const [offer, setOffer] = useState<Rewrite | null>(null);
  const [answer, setAnswer] = useState("");
  const [answerSaved, setAnswerSaved] = useState(false);
  const [rewriteProblem, setRewriteProblem] = useState("");
  const [pending, start] = useTransition();
  const { trigger, panel } = useReviewFocus(!offer ? "request" : offer.needs_user_clarification ? "question" : "review", pending);
  const text = own(value.text, lang);
  const other = own(value.text, lang === "fa" ? "en" : "fa");
  const set = (next: string) => onChange({ ...value, text: withText(value.text, lang, next) });
  const rewrite = () =>
    start(async () => {
      setRewriteProblem("");
      if (offer?.needs_user_clarification && answer.trim() && !answerSaved) {
        const kept = await answerQuestion(answer.trim()).catch(() => null);
        if (!kept?.ok) return setRewriteProblem(kept?.error.title || questions("unconfirmed"));
        // Saving the fact and asking for new wording are separate writes. A model
        // outage must leave the confirmed answer intact and retry only the latter.
        setAnswerSaved(true);
      }
      const result = await rewriteLine(resumeId, `${path}/text/${lang}`, text).catch(() => null);
      if (!result?.ok) return setRewriteProblem(result?.error.title || t("noSuggestion"));
      if (!result.data || (!result.data.needs_user_clarification && !result.data.rewritten_text?.trim())) return setRewriteProblem(t("noSuggestion"));
      if (!result.data.needs_user_clarification) {
        setAnswer("");
        setAnswerSaved(false);
      }
      if (!result.data.needs_user_clarification && result.data.rewritten_text === text) {
        toast({ title: t("noBetter") });
        return setOffer(null);
      }
      setOffer(result.data);
    });
  return (
    <>
      <div className="flex flex-wrap items-center gap-1">
        {value.hidden ? <span className="text-sm text-muted">{t("offPage")}</span> : null}
        {text.trim().length >= 3 && !offer ? (
          <Button ref={trigger} variant="ghost" size="sm" loading={pending} aria-label={pending ? t("writing") : undefined} onClick={rewrite}>
            <PenLine aria-hidden /> {rewriteProblem ? t("retryWording") : t("rewrite")}
          </Button>
        ) : null}
        {!text && other ? <Translate from={other} to={lang} onText={set} /> : null}
        <span className="ms-auto flex">
          <Button variant="ghost" size="icon-sm" className="max-sm:size-11" aria-label={t(value.hidden ? "putBack" : "takeOff", { name: label })} onClick={() => onChange({ ...value, hidden: value.hidden ? undefined : true })}>
            {value.hidden ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
          </Button>
          <Button variant="ghost" size="icon-sm" className="max-sm:size-11" aria-label={t("up", { name: label })} onClick={() => onMove(-1)}>
            <ArrowUp aria-hidden />
          </Button>
          <Button variant="ghost" size="icon-sm" className="max-sm:size-11" aria-label={t("down", { name: label })} onClick={() => onMove(1)}>
            <ArrowDown aria-hidden />
          </Button>
          <Button variant="ghost" size="icon-sm" className="max-sm:size-11" aria-label={t("remove", { name: label })} onClick={onRemove}>
            <Trash2 aria-hidden />
          </Button>
        </span>
      </div>
      {pending ? <p role="status" className="text-sm text-muted">{t("writing")}</p> : null}
      {rewriteProblem && !pending && !offer ? <p role="alert" className="text-sm font-medium">{rewriteProblem}</p> : null}
      {offer?.needs_user_clarification ? (
        <div ref={panel} className="grid gap-3 rounded-control border border-line-strong bg-surface-2 p-3">
          <Field icon={<Hash aria-hidden />} label={offer.clarification_question ?? t("question")} hint={answerSaved ? t("answerSaved") : t("answerHint")}>
            <Input dir="auto" value={answer} disabled={pending || answerSaved} onChange={(event) => setAnswer(event.target.value)} />
          </Field>
          {rewriteProblem ? <p role="alert" className="text-sm font-medium">{rewriteProblem}</p> : null}
          <div className="flex flex-wrap gap-2">
            <Button size="sm" loading={pending} disabled={pending || !answer.trim()} onClick={rewrite}>
              {answerSaved ? t("retryWording") : t("answer")}
            </Button>
            <Button size="sm" variant="ghost" disabled={pending} onClick={() => { setOffer(null); setAnswer(""); setAnswerSaved(false); setRewriteProblem(""); }}>
              {t("later")}
            </Button>
          </div>
        </div>
      ) : offer ? (
        <Offer
          reviewRef={panel}
          title={t("suggestion")}
          suggestionId={offer.suggestion_id}
          before={text}
          evidence={offer.evidence}
          text={offer.rewritten_text}
          onAccept={(next) => {
            set(next);
            setOffer(null);
          }}
          onReject={() => setOffer(null)}
        />
      ) : null}
    </>
  );
}

/** The fields of one row in each list. */
interface Shape {
  texts: string[];
  dates?: string[];
  /** Written the same in both languages. */
  plain?: string[];
  area?: string[];
  lines?: boolean;
}
const FIELDS: Record<ListName, Shape> = {
  experience: { texts: ["position", "company"], dates: ["start_date", "end_date"], lines: true },
  education: { texts: ["degree", "field_of_study", "institution"], dates: ["start_date", "end_date"] },
  projects: { texts: ["name"], dates: ["start_date", "end_date"], plain: ["url"], area: ["description"], lines: true },
  certificates: { texts: ["name", "issuer"], dates: ["issue_date"], plain: ["url"] },
  skills: { texts: ["name"] },
  languages: { texts: ["language"] },
  courses: { texts: ["name", "institution"], dates: ["date"], plain: ["url"] },
  awards: { texts: ["title", "issuer"], dates: ["date"], area: ["description"] },
  publications: { texts: ["title", "publisher"], dates: ["date"], plain: ["url"], area: ["description"] },
  volunteering: { texts: ["role", "organization"], dates: ["start_date", "end_date"], lines: true },
  references: { texts: ["name", "position", "company"], plain: ["email", "phone"], area: ["description"] },
};
const OWN: Shape = { texts: ["title", "subtitle"], dates: ["start_date", "end_date"], plain: ["url"], area: ["description"], lines: true };
const COMPACT: ListName[] = ["skills", "languages"];
const USUAL: ListName[] = ["experience", "projects", "education", "skills", "languages", "certificates"];
/** Shown once the person wants them. */
const MORE: ListName[] = ["courses", "awards", "publications", "volunteering", "references"];
const LEVELS = ["beginner", "intermediate", "advanced", "fluent", "native"] as const;
const MAX_OWN = 8;

const SIGNS: Record<ListName, LucideIcon> = {
  experience: Briefcase,
  projects: FolderKanban,
  education: GraduationCap,
  skills: Wrench,
  languages: Languages,
  certificates: BadgeCheck,
  courses: BookOpen,
  awards: Award,
  publications: Newspaper,
  volunteering: HeartHandshake,
  references: Users,
};

function ListSection({ name, content, ...props }: { name: ListName; content: Content; lang: Lang; change: Change; resumeId: string }) {
  const t = useTranslations("editor");
  return (
    <Rows
      {...props}
      grounds={() => groundsOf(content, props.lang)}
      name={name}
      path={`/${name}`}
      heading={t(`sections.${name}`)}
      addLabel={t(`add.${name}`)}
      list={rows(content, name)}
      shape={FIELDS[name]}
      set={(next) => props.change((c) => ({ ...c, [name]: next }))}
    />
  );
}

/** A section with a name of the person's own. */
function OwnPart({ part, index, lang, change, resumeId, grounds }: { part: OwnSection; index: number; grounds: () => Record<string, unknown>; lang: Lang; change: Change; resumeId: string }) {
  const t = useTranslations("editor");
  const heading = own(part.title, lang) || own(part.title, lang === "fa" ? "en" : "fa") || t("ownSection");
  const set = (next: OwnSection | null) => change((c) => ({ ...c, custom: (c.custom ?? []).flatMap((old) => (old.id === part.id ? (next ? [next] : []) : [old])) }));
  return (
    <Rows name={`custom-${part.id}`} path={`/custom/${index}/items`} heading={heading} addLabel={t("addItem")} list={part.items} shape={OWN} set={(items) => set({ ...part, items })} lang={lang} resumeId={resumeId} grounds={grounds}>
      <div className="flex items-end gap-2">
        <div className="flex-1">
          <TextBox required label={t("ownTitle")} lang={lang} value={part.title} onChange={(title) => set({ ...part, title: title as never })} />
        </div>
        <Button variant="ghost" size="icon" aria-label={t("remove", { name: heading })} onClick={() => set(null)}>
          <Trash2 aria-hidden />
        </Button>
      </div>
    </Rows>
  );
}

function Rows({ name, path, heading, addLabel, list, shape, set, lang, resumeId, grounds, children }: { grounds: () => Record<string, unknown>; name: string; path: string; heading: string; addLabel: string; list: Item[]; shape: Shape; set: (next: Item[]) => void; lang: Lang; resumeId: string; children?: ReactNode }) {
  const t = useTranslations("editor");
  const locale = useLocale() === "en" ? "en" : "fa";
  const { texts, dates = [], plain = [], area = [], lines } = shape;
  const edit = (index: number, item: Item) => set(list.map((row, i) => (i === index ? item : row)));
  const tools = (index: number, label: string) => (
    <span className="col-end-[-1] flex shrink-0 justify-self-end">
      <Button variant="ghost" size="icon-sm" className="max-sm:size-11" disabled={index === 0} aria-label={t("up", { name: label })} onClick={() => set(moved(list, index, index - 1))}>
        <ArrowUp aria-hidden />
      </Button>
      <Button variant="ghost" size="icon-sm" className="max-sm:size-11" disabled={index === list.length - 1} aria-label={t("down", { name: label })} onClick={() => set(moved(list, index, index + 1))}>
        <ArrowDown aria-hidden />
      </Button>
      <Button variant="ghost" size="icon-sm" className="max-sm:size-11" aria-label={t("remove", { name: label })} onClick={() => set(list.filter((_, i) => i !== index))}>
        <Trash2 aria-hidden />
      </Button>
    </span>
  );
  const title = (item: Item, index: number) => texts.map((key) => own(item[key], lang) || own(item[key], lang === "fa" ? "en" : "fa")).find(Boolean) || t("row", { n: index + 1 });
  const add = (
    <Button variant="outline" size="sm" className="justify-self-start" onClick={() => set([...list, {}])}>
      <Plus aria-hidden /> {addLabel}
    </Button>
  );
  const Sign = SIGNS[name as ListName] ?? PenLine; // a section with a name of the person's own
  return (
    <Card id={`section-${name}`} className="grid grid-cols-1 scroll-mt-24 gap-4 p-5">
      <SectionTitle icon={<Sign aria-hidden />} className="font-semibold">
        {heading}
      </SectionTitle>
      {children}
      {COMPACT.includes(name as ListName) ? (
        <ul className={name === "languages" ? "@container grid grid-cols-1 gap-3" : "grid grid-cols-[repeat(auto-fit,minmax(min(100%,20rem),1fr))] gap-3"}>
          {list.map((item, i) => (
            <li
              key={i}
              className={name === "languages"
                ? "grid grid-cols-1 items-center gap-2 @min-[21rem]:grid-cols-2 @min-[30rem]:grid-cols-[minmax(0,1fr)_11rem_auto]"
                : "flex flex-wrap items-center justify-end gap-2"}
            >
              <Input
                className={name === "languages" ? "max-sm:min-h-11" : "flex-[1_1_9rem] max-sm:min-h-11"}
                dir={lang === "fa" ? "rtl" : "ltr"}
                lang={lang}
                aria-label={t("item", { section: heading, n: i + 1 })}
                placeholder={own(item[texts[0]!], lang === "fa" ? "en" : "fa")}
                value={own(item[texts[0]!], lang)}
                onChange={(event) => edit(i, { ...item, [texts[0]!]: withText(item[texts[0]!], lang, event.target.value) })}
              />
              {name === "languages" ? (
                <NativeSelect aria-label={t("levelOf", { name: title(item, i) })} className="max-sm:min-h-11" value={String(item.level ?? "")} onChange={(event) => edit(i, { ...item, level: event.target.value || undefined })}>
                  <option value="">{t("noLevel")}</option>
                  {LEVELS.map((level) => (
                    <option key={level} value={level}>
                      {t(`levels.${level}`)}
                    </option>
                  ))}
                </NativeSelect>
              ) : null}
              {tools(i, title(item, i))}
            </li>
          ))}
        </ul>
      ) : (
        list.map((item, i) => (
          <section key={i} id={`${name}-${i}`} aria-label={title(item, i)} className="grid grid-cols-1 scroll-mt-24 gap-3 rounded-control border border-line p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 dir="auto" className="min-w-0 flex-[1_1_10rem] text-sm font-medium [overflow-wrap:anywhere]">
                {title(item, i)}
              </h3>
              <span className="ms-auto flex max-w-full flex-wrap items-center justify-end">
                {item.hidden ? <span className="text-sm text-muted">{t("offPage")}</span> : null}
                <Button variant="ghost" size="icon-sm" className="max-sm:size-11" aria-label={t(item.hidden ? "putBack" : "takeOff", { name: title(item, i) })} onClick={() => edit(i, { ...item, hidden: item.hidden ? undefined : true })}>
                  {item.hidden ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
                </Button>
                {tools(i, title(item, i))}
              </span>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {texts.map((key) => (
                <TextBox key={key} label={t(`fields.${key}`)} lang={lang} value={item[key]} onChange={(value) => edit(i, { ...item, [key]: value })} />
              ))}
              {dates.map((key) => (
                <PlainBox key={key} label={t(`fields.${key}`)} hint={key === "end_date" ? t("endHint") : t("dateHint")} value={item[key]} onChange={(value) => edit(i, { ...item, [key]: value })} />
              ))}
              {plain.map((key) => (
                <PlainBox key={key} label={t(`fields.${key}`)} value={item[key]} onChange={(value) => edit(i, { ...item, [key]: value })} />
              ))}
            </div>
            {area.map((key) => (
              <TextBox key={key} area label={t(`fields.${key}`)} lang={lang} value={item[key]} onChange={(value) => edit(i, { ...item, [key]: value })} />
            ))}
            {lines ? (
              <div className="grid gap-2">
                <p className="text-sm font-medium">{t("lines")}</p>
                <ul className="grid gap-3">
                  {highlights(item).map((line, j) => {
                    const all = highlights(item);
                    return (
                      <Line
                        key={j}
                        resumeId={resumeId}
                        path={`${path}/${i}/highlights/${j}`}
                        label={t("line", { n: j + 1 })}
                        value={line}
                        lang={lang}
                        onChange={(next) => edit(i, { ...item, highlights: all.map((h, k) => (k === j ? next : h)) })}
                        onRemove={() => edit(i, { ...item, highlights: all.filter((_, k) => k !== j) })}
                        onMove={(by) => edit(i, { ...item, highlights: moved(all, j, j + by) })}
                      />
                    );
                  })}
                </ul>
                <Button variant="ghost" size="sm" className="justify-self-start" onClick={() => edit(i, { ...item, highlights: [...highlights(item), { text: {} }] })}>
                  <Plus aria-hidden /> {t("addLine")}
                </Button>
                {highlights(item).filter((line) => own(line.text, lang)).length > 1 ? (
                  <RefineText
                    product="vitrin"
                    surface="resume.entry"
                    locale={locale}
                    field={`What a person did in one job or project of a résumé: ${title(item, i)}. One result on each line; keep one line for each.`}
                    actions={["stronger", "shorten", "clearer", "fix", "custom"]}
                    facts={grounds}
                    read={() =>
                      highlights(item)
                        .map((line) => own(line.text, lang))
                        .filter(Boolean)
                        .join("\n")
                    }
                    write={(text) => edit(i, { ...item, highlights: relined(highlights(item), lang, text) })}
                  >
                    {t("refineAll")}
                  </RefineText>
                ) : null}
              </div>
            ) : null}
          </section>
        ))
      )}
      {add}
    </Card>
  );
}

/** Links on the first page: a website, a profile, a portfolio. The first one can become a QR code. */
function Links({ links, onChange }: { links: { label?: string; url?: string }[]; onChange: (links: { label?: string; url?: string }[]) => void }) {
  const t = useTranslations("editor");
  const shown = links.length ? links : [{}];
  return (
    <div className="grid min-w-0 content-start gap-2">
      {shown.map((link, i) => (
        <div key={i} className="flex items-end gap-1">
          <div className="min-w-0 flex-1">
            <PlainBox label={i ? t("linkN", { n: i + 1 }) : t("fields.link")} value={link.url} onChange={(url) => onChange(url || shown.length > 1 ? shown.map((old, j) => (j === i ? { ...old, url } : old)) : [])} />
          </div>
          {shown.length > 1 ? (
            <Button variant="ghost" size="icon" aria-label={t("remove", { name: t("linkN", { n: i + 1 }) })} onClick={() => onChange(shown.filter((_, j) => j !== i))}>
              <Trash2 aria-hidden />
            </Button>
          ) : null}
        </div>
      ))}
      {shown.length < 6 && shown.at(-1)?.url ? (
        <Button variant="ghost" size="sm" className="justify-self-start" onClick={() => onChange([...shown, {}])}>
          <Plus aria-hidden /> {t("addLink")}
        </Button>
      ) : null}
    </div>
  );
}

/** The writing desk: fields or the design on one side, the pages as they print (or the check) on the other. */
export function Editor({ id, revision: opened, content: first, start }: { id: string; revision: number; content: Content; start?: Lang }) {
  const t = useTranslations("editor");
  const locale = useLocale() === "en" ? "en" : "fa";
  const [lang, setLang] = useState<Lang>(start ?? locale);
  const [panel, setPanel] = useState("preview");
  const [desk, setDesk] = useState("write");
  const [kept, setKept] = useState(opened);
  const seen = usePreview(id, lang, kept);
  const [content, setContent] = useState<Content>(first);
  const [state, setState] = useState<SaveState>("saved");
  const [problem, setProblem] = useState("");
  const saved = useRef(first);
  const revision = useRef(opened);
  const busy = useRef(false);
  const reconciling = useRef(false);
  const latest = useRef(first);
  const waiting = useDebounced(content, 900);

  const save = useCallback(async (confirmed = false) => {
    if (busy.current || (reconciling.current && !confirmed)) return;
    busy.current = true;
    // goes on until what is on the screen is what is stored: typing continues while a save is on its way
    for (;;) {
      const target = latest.current;
      const steps = changes(saved.current, target);
      if (!steps.length && !reconciling.current) {
        setState("saved");
        break;
      }
      setState("saving");
      const answer = await saveResume(id, revision.current, steps, reconciling.current).catch(() => ({ failed: "" }));
      if ("revision" in answer) {
        revision.current = answer.revision;
        saved.current = target;
        setKept(answer.revision);
        // A patch over a newer revision also retains the other tab's changes
        // outside the edited sections. Adopt that result once typing catches up.
        if (reconciling.current && latest.current === target) {
          if (!answer.content) {
            setProblem("");
            setState("failed");
            break;
          }
          reconciling.current = false;
          saved.current = latest.current = answer.content;
          setContent(answer.content);
        }
        continue;
      }
      if ("conflict" in answer) {
        reconciling.current = true;
        revision.current = answer.conflict;
        setState("conflict");
      } else {
        setProblem(answer.failed);
        setState("failed");
      }
      break;
    }
    busy.current = false;
  }, [id]);

  useEffect(() => {
    if (state !== "conflict") void save();
    // a conflict waits for the person's choice
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [waiting, save]);

  useEffect(() => {
    if (state === "saved") return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [state]);

  const change: Change = (make) => {
    const next = make(latest.current);
    latest.current = next;
    setContent(next);
    if (state === "saved") setState("saving");
  };
  /** Opens the fields, also from the design view, and goes to one of them. */
  const goTo = (at: string) => {
    setDesk("write");
    // the fields are there after the next paint
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const target = document.getElementById(at);
        target?.scrollIntoView({ behavior: "smooth", block: "start" });
        target?.querySelector<HTMLElement>("input,textarea")?.focus({ preventScroll: true });
      }),
    );
  };
  const basics = content.basics ?? {};
  const contacts = basics.contacts ?? {};
  const setBasics = (part: Partial<NonNullable<Content["basics"]>>) => change((c) => ({ ...c, basics: { ...c.basics, ...part } }));
  const setContacts = (part: Partial<NonNullable<typeof contacts>>) => setBasics({ contacts: { ...contacts, ...part } });
  const links = contacts.links ?? [];

  const more = MORE.filter((name) => rows(content, name).length);
  const unused = MORE.filter((name) => !more.includes(name));

  return (
    <div className="grid grid-cols-1 gap-5">
      <div className="sticky top-16 z-20 -mx-1 flex flex-wrap items-center gap-3 border-b border-line bg-bg px-1 py-2 lg:top-0">
        <Segmented
          label={t("desk")}
          value={desk}
          onValueChange={setDesk}
          options={[
            { value: "write", label: t("write"), icon: <PenLine aria-hidden /> },
            { value: "design", label: t("design"), icon: <Palette aria-hidden /> },
          ]}
        />
        <Segmented
          label={t("language")}
          value={lang}
          onValueChange={(value) => setLang(value as Lang)}
          options={[
            { value: "fa", label: t("fa") },
            { value: "en", label: t("en") },
          ]}
        />
        <p role="status" aria-label={t("saveStatus")} className="text-sm text-muted">
          {state === "conflict" || state === "failed" ? t("notSaved") : t(state)}
        </p>
      </div>
      {state === "conflict" ? (
        <Alert
          tone="warning"
          title={t("conflict")}
          action={
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={() => window.location.reload()}>
                <RotateCcw aria-hidden /> {t("loadOther")}
              </Button>
              <Button size="sm" onClick={() => void save(true)}>
                <Save aria-hidden /> {t("keepMine")}
              </Button>
            </div>
          }
        >
          {t("conflictBody")}
        </Alert>
      ) : state === "failed" ? (
        <Alert tone="danger" title={problem || t("failed")} action={<Button size="sm" variant="outline" onClick={() => void save(true)}><RotateCcw aria-hidden /> {t("again")}</Button>} />
      ) : null}
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        {desk === "design" ? (
          seen.design ? (
            <div className="grid grid-cols-1 gap-5">
              <Shorter key={lang} content={content} lang={lang} pages={seen.preview?.count ?? 1} change={change} onWrite={goTo} />
              <DesignPanel id={id} content={content} lang={lang} design={seen.design} preview={seen.preview} ready={state === "saved"} change={change} />
            </div>
          ) : (
            <Card className="p-5 text-sm text-muted">{seen.state === "failed" ? t("noPages") : t("drawing")}</Card>
          )
        ) : (
        <div className="grid grid-cols-1 gap-5">
          <Card id="section-basics" className="grid grid-cols-1 scroll-mt-24 gap-4 p-5">
            <SectionTitle icon={<UserRound aria-hidden />} className="font-semibold">{t("sections.basics")}</SectionTitle>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <TextBox required label={t("fields.full_name")} lang={lang} value={basics.full_name} onChange={(value) => setBasics({ full_name: value as never })} />
              <TextBox label={t("fields.headline")} lang={lang} value={basics.headline} onChange={(value) => setBasics({ headline: value as never })} />
              <PlainBox type="email" label={t("fields.email")} value={contacts.email} onChange={(email) => setContacts({ email })} />
              <PlainBox type="tel" label={t("fields.phone")} value={contacts.phone} onChange={(phone) => setContacts({ phone })} />
              <TextBox label={t("fields.city")} lang={lang} value={contacts.location?.city} onChange={(city) => setContacts({ location: { ...contacts.location, city: city as never } })} />
              <Links links={links} onChange={(next) => setContacts({ links: next })} />
            </div>
            <TextBox area label={t("fields.summary")} lang={lang} value={basics.summary} onChange={(value) => setBasics({ summary: value as never })} />
            <RefineText
              product="vitrin"
              surface="resume.summary"
              locale={locale}
              field="The summary at the top of a résumé, two to four sentences"
              actions={["clearer", "shorten", "stronger", "fix", "custom"]}
              facts={() => groundsOf(content, lang)}
              read={() => own(basics.summary, lang)}
              write={(text) => setBasics({ summary: withText(basics.summary, lang, text) as never })}
            />
          </Card>
          {[...USUAL, ...more].map((name) => (
            <ListSection key={name} name={name} content={content} lang={lang} change={change} resumeId={id} />
          ))}
          {(content.custom ?? []).map((part, i) => (
            <OwnPart key={part.id} grounds={() => groundsOf(content, lang)} part={part} index={i} lang={lang} change={change} resumeId={id} />
          ))}
          <Card className="grid gap-3 p-5" id="section-more">
            <SectionTitle icon={<ListPlus aria-hidden />} className="font-semibold">{t("moreSections")}</SectionTitle>
            <div className="flex flex-wrap gap-2">
              {unused.map((name) => (
                <Button key={name} variant="outline" size="sm" onClick={() => change((c) => ({ ...c, [name]: [{}] }))}>
                  <Plus aria-hidden /> {t(`sections.${name}`)}
                </Button>
              ))}
              {(content.custom?.length ?? 0) < MAX_OWN ? (
                <Button variant="outline" size="sm" onClick={() => change((c) => ({ ...c, custom: [...(c.custom ?? []), { id: crypto.randomUUID().slice(0, 8), title: {}, items: [{}] }] }))}>
                  <Plus aria-hidden /> {t("ownSection")}
                </Button>
              ) : null}
            </div>
          </Card>
        </div>
        )}
        <div className="grid grid-cols-1 gap-4 xl:sticky xl:top-16 xl:max-h-[calc(100dvh-10rem)] xl:overflow-y-auto">
          <Segmented
            label={t("panel")}
            className="max-w-full flex-wrap justify-self-start"
            value={panel}
            onValueChange={setPanel}
            options={[
              { value: "preview", label: t("preview"), icon: <Eye aria-hidden /> },
              { value: "questions", label: t("questions"), icon: <MessageSquareText aria-hidden /> },
              { value: "check", label: t("check"), icon: <ListChecks aria-hidden /> },
            ]}
          />
          {panel === "preview" ? <TranslateRest key={lang} content={content} lang={lang} change={change} /> : null}
          {panel === "preview" ? noText(content, lang) ? null : <PreviewPanel seen={seen} content={content} lang={lang} /> : null}
          {panel === "questions" ? <Questions key={lang} resumeId={id} content={content} lang={lang} change={change} /> : null}
          {panel === "check" ? <CheckPanel id={id} ready={state === "saved"} content={content} onWrite={goTo} /> : null}
        </div>
      </div>
    </div>
  );
}
