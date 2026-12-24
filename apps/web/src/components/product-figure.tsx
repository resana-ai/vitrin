"use client";

import { IsoFigure, type IsoStep } from "@resana/ui/iso";
import { renderScene, VIEW } from "@resana/ui/iso/engine";
import { ArrowLeft, Clock, FileDown, FileInput, FileText, Gauge, Globe, History, Link2, ListChecks, Mail, MessageSquareText, PenLine, ScanSearch, UserRound } from "lucide-react";
import { useLocale } from "next-intl";
import type { ComponentProps } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import { type SceneName, scenes } from "./scenes";

type Text = readonly [en: string, fa: string];
type Entry = { id: string; icon: IsoStep["icon"]; label: Text; description: Text; href: string };

const entries: Record<SceneName, readonly Entry[]> = {
  home: [
    { id: "facts", icon: ListChecks, label: ["My facts", "سوابق من"], description: ["Confirm your jobs, skills and results once.", "شغل‌ها، مهارت‌ها و نتیجه‌ها را یک بار تأیید کنید."], href: "/facts" },
    { id: "resume", icon: FileText, label: ["Résumé", "رزومه"], description: ["Write in Persian and English, with every change saved.", "فارسی و انگلیسی بنویسید؛ هر تغییر ذخیره می‌شود."], href: "/resumes" },
    { id: "job", icon: ScanSearch, label: ["Job", "آگهی"], description: ["See which requirements your résumé covers.", "ببینید رزومه‌تان چقدر به آگهی می‌خورد."], href: "/tailor" },
    { id: "page", icon: Globe, label: ["Page", "صفحه"], description: ["Publish a page without showing your email or phone.", "صفحه‌ای منتشر کنید که ایمیل و تلفن را نشان نمی‌دهد."], href: "/page" },
  ],
  resumes: [
    { id: "write", icon: PenLine, label: ["New résumé", "رزومهٔ جدید"], description: ["", ""], href: "/resumes/new" },
    { id: "check", icon: Gauge, label: ["Match a job", "تطبیق با آگهی"], description: ["", ""], href: "/tailor" },
    { id: "versions", icon: History, label: ["Files", "فایل‌ها"], description: ["", ""], href: "/exports" },
  ],
  facts: [
    { id: "file", icon: FileInput, label: ["Read a file", "خواندن فایل"], description: ["", ""], href: "/import" },
    { id: "read", icon: FileText, label: ["Résumés", "رزومه‌ها"], description: ["", ""], href: "/resumes" },
    { id: "confirm", icon: ListChecks, label: ["My facts", "سوابق من"], description: ["", ""], href: "/facts" },
  ],
  tailor: [
    { id: "job", icon: ScanSearch, label: ["Match a job", "تطبیق با آگهی"], description: ["", ""], href: "/tailor" },
    { id: "variant", icon: FileText, label: ["Résumés", "رزومه‌ها"], description: ["", ""], href: "/resumes" },
    { id: "suggest", icon: Mail, label: ["Cover letters", "نامه‌ها"], description: ["", ""], href: "/letters" },
  ],
  letters: [
    { id: "letter", icon: Mail, label: ["Cover letters", "نامه‌ها"], description: ["", ""], href: "/letters" },
    { id: "tone", icon: MessageSquareText, label: ["Match a job", "تطبیق با آگهی"], description: ["", ""], href: "/tailor" },
    { id: "resume", icon: FileText, label: ["Résumés", "رزومه‌ها"], description: ["", ""], href: "/resumes" },
    { id: "reader", icon: Link2, label: ["Share links", "لینک‌ها"], description: ["", ""], href: "/shares" },
  ],
  share: [
    { id: "files", icon: FileDown, label: ["Files", "فایل‌ها"], description: ["", ""], href: "/exports" },
    { id: "link", icon: Link2, label: ["Share links", "لینک‌ها"], description: ["", ""], href: "/shares" },
    { id: "stop", icon: Clock, label: ["My page", "صفحهٔ من"], description: ["", ""], href: "/page" },
  ],
  page: [
    { id: "page", icon: Globe, label: ["My page", "صفحهٔ من"], description: ["", ""], href: "/page" },
    { id: "messages", icon: MessageSquareText, label: ["Messages", "پیام‌ها"], description: ["", ""], href: "/page/messages" },
    { id: "visitors", icon: UserRound, label: ["Badges", "نشان‌ها"], description: ["", ""], href: "/page/badges" },
  ],
};

/** The scene of a section. Its pieces answer to the pointer; its buttons lead to the pages they show. */
export function ProductFigure({ panel = false, scene = "home" }: { panel?: boolean; scene?: SceneName }) {
  const fa = useLocale() === "fa";
  const here = usePathname();
  // the first piece is the one that speaks: a link to the page the person is on already comes last
  const ordered = [...entries[scene]].sort((a, b) => Number(a.href === here) - Number(b.href === here));
  const pick = (text: Text) => text[fa ? 1 : 0];
  return (
    <IsoFigure
      scene={scenes[scene]}
      size={panel ? "panel" : "hero"}
      label={fa ? "تصویر تعاملی" : "Interactive picture"}
      hint={fa ? "با کلیدهای چپ و راست بین بخش‌ها حرکت کنید. برای چرخاندن تصویر، شیفت را هم نگه دارید." : "Use the arrow keys to move between parts. Hold Shift and press Left or Right to rotate."}
      steps={ordered.map((entry) => ({
        ...entry,
        label: pick(entry.label),
        description: pick(entry.description),
      }))}
      renderLink={(step) => (
        <Link className="product-step" href={step.href as ComponentProps<typeof Link>["href"]}>
          <step.icon aria-hidden className="size-4" />
          {step.label}
          <ArrowLeft aria-hidden className="size-4 ltr:rotate-180" />
        </Link>
      )}
    />
  );
}

/** The same scene as a still picture. */
export function ProductScene({ className = "", scene = "home" }: { className?: string; scene?: SceneName }) {
  return <svg aria-hidden className={`iso-scene ${className}`} viewBox={`0 0 ${VIEW[0]} ${VIEW[1]}`} dangerouslySetInnerHTML={{ __html: renderScene(scenes[scene]) }} />;
}
