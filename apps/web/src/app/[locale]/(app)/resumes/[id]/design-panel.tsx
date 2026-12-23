"use client";

import { Alert } from "@resana/ui/alert";
import { Button } from "@resana/ui/button";
import { Card } from "@resana/ui/card";
import { Field } from "@resana/ui/field";
import { Input } from "@resana/ui/input";
import { SectionTitle } from "@resana/ui/section-title";
import { Segmented } from "@resana/ui/segmented";
import { SwitchField } from "@resana/ui/switch";
import { toast } from "@resana/ui/toast";
import { ArrowDown, ArrowUp, Briefcase, Check, Columns2, Eye, EyeOff, FileText, GraduationCap, LayoutGrid, LayoutTemplate, ListOrdered, Maximize2, Palette, RotateCcw, ScanText, Sparkles } from "lucide-react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { ACCENTS, chosenTemplates, type Design, isPlain, KINDS, type Kind, type Preview, withTemplate } from "@/lib/design";
import { formatter } from "@/lib/format";
import { fitResume } from "@/lib/mutations";
import { type Content, type Lang, moved } from "@/lib/resume";
import { Photos } from "./photos";

const KIND_ICONS = { all: LayoutGrid, simple: FileText, twoColumns: Columns2, creative: Sparkles, formal: Briefcase, study: GraduationCap } as const;

type Fit = Pick<Design, "text_size" | "spacing" | "margin">;

function Slider({ label, value, min, max, unit, onChange }: { label: string; value: number; min: number; max: number; unit: string; onChange: (value: number) => void }) {
  const f = formatter(useLocale());
  return (
    <Field label={label} hint={`${f.number(value)}${unit}`}>
      <input type="range" className="h-8 w-full accent-current" min={min} max={max} value={value} aria-valuetext={`${f.number(value)}${unit}`} onChange={(event) => onChange(Number(event.target.value))} />
    </Field>
  );
}

/** How the résumé looks. Every choice is saved with it, so the file, the link and the preview are the same. */
export function DesignPanel({ id, content, lang, design: drawn, preview, ready, change }: { id: string; content: Content; lang: Lang; design: Design; preview: Preview | null; ready: boolean; change: (make: (content: Content) => Content) => void }) {
  const t = useTranslations("design");
  const f = formatter(useLocale());
  const [suggestion, setOffer] = useState<{
    id: string;
    lang: Lang;
    source: Content;
    dimensions: Fit;
  } | null>(null);
  const offer = ready && suggestion?.id === id && suggestion.lang === lang && suggestion.source === content
    ? suggestion.dimensions
    : null;
  const [pending, start] = useTransition();
  const [kind, setKind] = useState<Kind | "all">("all");
  const [plain, setPlain] = useState(false);
  const listed = chosenTemplates(kind, plain);
  // what the person chose just now, over what the last drawing says about the rest
  const design: Design = { ...drawn, ...(content.design?.template && content.design.template !== drawn.template ? {} : content.design) };
  const template = content.design?.template ?? drawn.template;
  const set = (part: Partial<Design>) => {
    setOffer(null);
    change((c) => ({ ...c, design: { ...c.design, ...part } }));
  };
  const sections = preview?.sections ?? [];
  const chosen = content.design?.order ?? [];
  const ordered = chosen.length ? [...sections].sort((a, b) => (chosen.indexOf(a.name) + 1 || 99) - (chosen.indexOf(b.name) + 1 || 99)) : sections;
  const names = ordered.map((section) => section.name);
  const hidden = content.design?.hidden ?? [];
  const hasLink = !!content.basics?.contacts?.links?.some((link) => link?.url);
  return (
    <div className="grid gap-5">
      <Card className="grid gap-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-semibold">
            <LayoutTemplate aria-hidden className="size-4 text-muted" /> {t("template")}
          </h2>
          <p className="text-sm text-muted" aria-live="polite">
            {t("templateCount", { count: listed.length, shown: f.number(listed.length) })}
          </p>
        </div>
        <div role="group" aria-label={t("kinds.label")} className="flex flex-wrap gap-2">
          {(["all", ...KINDS] as const).map((name) => {
            const Icon = KIND_ICONS[name];
            return (
              <Button key={name} size="sm" variant={kind === name ? "secondary" : "ghost"} aria-pressed={kind === name} onClick={() => setKind(name)}>
                <Icon aria-hidden /> {t(`kinds.${name}`)}
              </Button>
            );
          })}
        </div>
        <SwitchField label={t("plainOnly")} description={t("plainHint")} checked={plain} onCheckedChange={setPlain} />
        {listed.includes(template) ? null : <p className="text-sm text-muted">{t("notListed", { name: t(`templates.${template}`) })}</p>}
        <div role="radiogroup" aria-label={t("template")} className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {listed.map((name) => (
            <label key={name} className="group relative cursor-pointer rounded-control">
              <input
                type="radio"
                name="template"
                value={name}
                checked={template === name}
                className="peer sr-only"
                onChange={() => {
                  setOffer(null);
                  change((c) => ({ ...c, design: withTemplate(c.design, name) }));
                }}
              />
              <span className="block overflow-hidden rounded-control border border-line bg-white transition-shadow group-hover:border-line-strong peer-checked:ring-2 peer-checked:ring-fg peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring">
                <Image src={`/designs/${name}-${lang}.webp`} alt="" width={360} height={509} loading="lazy" unoptimized className="h-auto w-full" />
              </span>
              <span className="mt-1.5 flex items-center gap-1 text-sm">
                {template === name ? <Check aria-hidden className="size-4" /> : null}
                {t(`templates.${name}`)}
                {isPlain(name) ? <ScanText aria-label={t("plain")} role="img" className="ms-auto size-4 text-muted" /> : null}
              </span>
            </label>
          ))}
        </div>
      </Card>

      {preview && preview.count > 1 && (preview.can_fit || offer) ? (
        <Card className="grid gap-3 p-5" data-fit>
          <SectionTitle className="font-semibold">{t("fitTitle")}</SectionTitle>
          <p className="text-sm text-muted">{offer ? t("fitOffer", { text: f.number(offer.text_size), spacing: f.number(offer.spacing), margin: f.number(offer.margin) }) : t("fitBody")}</p>
          <div className="flex flex-wrap gap-2">
            {offer ? (
              <>
                <Button size="sm" onClick={() => set(offer)}>
                  <Check aria-hidden /> {t("fitUse")}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setOffer(null)}>
                  {t("fitLeave")}
                </Button>
              </>
            ) : (
              <Button
                size="sm"
                variant="outline"
                loading={pending}
                disabled={!ready}
                onClick={() =>
                  start(async () => {
                    const result = await fitResume(id, lang);
                    if (result.ok && result.data) {
                      const { text_size, spacing, margin } = result.data;
                      setOffer({ id, lang, source: content, dimensions: { text_size, spacing, margin } });
                    } else if (!result.ok) toast({ title: result.error.title, tone: "danger" });
                  })
                }
              >
                <Maximize2 aria-hidden /> {t("fit")}
              </Button>
            )}
          </div>
        </Card>
      ) : null}

      <Card className="grid gap-5 p-5">
        <h2 className="flex items-center gap-2 font-semibold">
          <Palette aria-hidden className="size-4 text-muted" /> {t("look")}
        </h2>
        <fieldset>
          <legend className="mb-2 text-sm font-medium">{t("accent")}</legend>
          <div className="flex flex-wrap items-center gap-2">
            {ACCENTS.map((color) => (
              <button
                key={color}
                type="button"
                aria-label={t(`colors.${color.slice(1) as "171717"}`)}
                aria-pressed={design.accent.toLowerCase() === color}
                onClick={() => set({ accent: color })}
                style={{ backgroundColor: color }}
                className="size-9 rounded-full border-2 border-line-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-pressed:ring-2 aria-pressed:ring-fg aria-pressed:ring-offset-2 aria-pressed:ring-offset-surface"
              />
            ))}
            <input type="color" aria-label={t("otherColor")} title={t("otherColor")} value={design.accent} onChange={(event) => set({ accent: event.target.value })} className="h-9 w-12 cursor-pointer rounded-control border border-line bg-transparent p-1" />
          </div>
        </fieldset>
        <div className="flex flex-wrap gap-5">
          <div className="grid gap-1.5">
            <p className="text-sm font-medium">{t("font")}</p>
            <Segmented label={t("font")} value={design.font} onValueChange={(font) => set({ font: font as Design["font"] })} options={(["vazirmatn", "sora"] as const).map((value) => ({ value, label: t(`fonts.${value}`) }))} />
          </div>
          <div className="grid gap-1.5">
            <p className="text-sm font-medium">{t("paper")}</p>
            <Segmented label={t("paper")} value={design.paper} onValueChange={(paper) => set({ paper: paper as Design["paper"] })} options={["A4", "Letter"].map((value) => ({ value, label: value }))} />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Slider label={t("textSize")} value={design.text_size} min={80} max={120} unit={t("percent")} onChange={(text_size) => set({ text_size })} />
          <Slider label={t("spacing")} value={design.spacing} min={60} max={140} unit={t("percent")} onChange={(spacing) => set({ spacing })} />
          <Slider label={t("margin")} value={design.margin} min={8} max={28} unit={t("mm")} onChange={(margin) => set({ margin })} />
        </div>
        <SwitchField label={t("icons")} description={t("iconsHint")} checked={design.icons} onCheckedChange={(icons) => set({ icons })} />
        <div className="grid gap-1.5">
          <p className="text-sm font-medium">{t("levels")}</p>
          <Segmented label={t("levels")} value={design.levels} onValueChange={(levels) => set({ levels: levels as Design["levels"] })} options={(["words", "dots", "bars"] as const).map((value) => ({ value, label: t(`levelKinds.${value}`) }))} className="justify-self-start" />
          <p className="text-xs text-muted">{t("levelsHint")}</p>
        </div>
        <SwitchField label={t("pageNumbers")} description={t("pageNumbersHint")} checked={design.page_numbers} onCheckedChange={(page_numbers) => set({ page_numbers })} />
        <SwitchField label={t("qr")} description={hasLink ? t("qrHint") : t("qrNeedsLink")} checked={design.qr} onCheckedChange={(qr) => set({ qr })} />
      </Card>

      <Photos
        chosen={typeof content.basics?.photo === "string" ? content.basics.photo : null}
        shown={design.photo}
        shape={design.photo_shape}
        onChoose={(photo) => {
          setOffer(null);
          change((c) => ({ ...c, basics: { ...c.basics, photo: photo ?? undefined }, design: { ...c.design, photo: photo !== null } }));
        }}
        onShow={(photo) => set({ photo })}
        onShape={(photo_shape) => set({ photo_shape })}
      />

      <Card className="grid gap-4 p-5">
        <div>
          <h2 className="flex items-center gap-2 font-semibold">
            <ListOrdered aria-hidden className="size-4 text-muted" /> {t("sections")}
          </h2>
          <p className="mt-1 text-sm text-muted">{t("sectionsHint")}</p>
        </div>
        {ordered.length ? (
          <ul className="grid gap-2">
            {ordered.map((section, i) => {
              const off = hidden.includes(section.name);
              const own = content.design?.titles?.[section.name]?.[lang] ?? "";
              const move = (by: number) => set({ order: moved(names, i, i + by) });
              return (
                <li key={section.name} className="flex items-center gap-1" data-section={section.name}>
                  <Input
                    dir={lang === "fa" ? "rtl" : "ltr"}
                    lang={lang}
                    maxLength={60}
                    aria-label={t("titleOf", { name: section.title })}
                    placeholder={section.title}
                    value={own}
                    className={off ? "opacity-60" : undefined}
                    onChange={(event) => set({ titles: { ...content.design?.titles, [section.name]: { ...content.design?.titles?.[section.name], [lang]: event.target.value } } })}
                  />
                  <Button variant="ghost" size="icon-sm" disabled={i === 0} aria-label={t("up", { name: section.title })} onClick={() => move(-1)}>
                    <ArrowUp aria-hidden />
                  </Button>
                  <Button variant="ghost" size="icon-sm" disabled={i === ordered.length - 1} aria-label={t("down", { name: section.title })} onClick={() => move(1)}>
                    <ArrowDown aria-hidden />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={off ? t("show", { name: section.title }) : t("hide", { name: section.title })}
                    onClick={() => set({ hidden: off ? hidden.filter((name) => name !== section.name) : [...hidden, section.name] })}
                  >
                    {off ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
                  </Button>
                </li>
              );
            })}
          </ul>
        ) : (
          <Alert title={t("noSections")} />
        )}
      </Card>
      <Button variant="ghost" className="justify-self-start" onClick={() => change((c) => ({ ...c, design: { template } }))}>
        <RotateCcw aria-hidden /> {t("reset")}
      </Button>
    </div>
  );
}
