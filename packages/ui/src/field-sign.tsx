import {
  ArrowUpDown,
  AtSign,
  Banknote,
  Briefcase,
  Building2,
  CalendarDays,
  Clock,
  FileText,
  Flag,
  Globe,
  Hash,
  KeyRound,
  Languages,
  Layers,
  Link2,
  type LucideIcon,
  Mail,
  MapPin,
  MessageCircleQuestion,
  Palette,
  PenLine,
  Phone,
  Search,
  Tag,
  UserRound,
  UsersRound,
} from "lucide-react";
import type { ReactNode } from "react";
import { wordsOf } from "./section-title";
import { topicIcon } from "./topics";

/** What a form field asks for, by the words of its label. The narrow words stand first; the topics of headings come after them. */
const asks: readonly (readonly [words: RegExp, icon: LucideIcon])[] = [
  [/e-?mail|ایمیل|رایانامه/i, Mail],
  [/phone|mobile|\btel\b|تلفن|موبایل|شمار(?:ه|هٔ|ۀ|ه‌ی) (?:تماس|همراه)/i, Phone],
  [/password|passcode|\bcode\b|رمز|گذرواژه|(?:^|\s)کد(?:\s|$)/i, KeyRound],
  [/user ?name|handle|نام کاربری|شناسه/i, AtSign],
  [/website|\burl\b|\blink\b|address of the page|وب‌?سایت|پیوند|لینک/i, Link2],
  [/search|جست‌?وجو|جستجو/i, Search],
  [/salary|pay\b|price|amount|budget|currency|حقوق|دستمزد|مبلغ|قیمت|بودجه|واحد پول|هزینه/i, Banknote],
  [/time ?zone|منطقه(?:‌ی|ٔ)? زمانی/i, Globe],
  [/language|\blocale\b|زبان/i, Languages],
  [/\bcity|country|location|\bplace|province|address|شهر|کشور|استان|مکان|محل|نشانی|آدرس/i, MapPin],
  [/company|employer|organi[sz]ation|branch|شرکت|سازمان|کارفرما|شعبه/i, Building2],
  [/deadline|\bdate|\bday|month|year|birth|تاریخ|مهلت|(?:^|\s)(?:روز|ماه|سال)/i, CalendarDays],
  [/\btime|hour|minute|duration|ساعت|زمان|دقیقه|مدت/i, Clock],
  [/colou?r|theme|رنگ|پوسته/i, Palette],
  [/reason|why|دلیل|علت|چرا/i, MessageCircleQuestion],
  [/sort|order by|ترتیب|مرتب/i, ArrowUpDown],
  [/how many|number of|count|quantity|maximum|minimum|تعداد|بیشترین|کمترین|حداکثر|حداقل/i, Hash],
  [/priority|urgen|اولویت|فوریت/i, Flag],
  [/first name|last name|full name|your name|نام و نام خانوادگی|نام خانوادگی|نام شما/i, UserRound],
  [/\btype|\bkind|category|نوع|دسته/i, Layers],
];
/** Wide words, asked only when nothing else fits. */
const wide: readonly (readonly [words: RegExp, icon: LucideIcon])[] = [
  [/capacity|seats|ظرفیت|چند نفر/i, UsersRound],
  [/topic|subject|headline|موضوع/i, Tag],
  [/your work|what you do|کار شما|شغل شما/i, Briefcase],
  [/\bend\b|\bends\b|\bstart|پایان|شروع/i, Clock],
  [/description|text|comment|message|شرح|توضیح|متن|نظر/i, PenLine],
  [/\bname|title|label|نام|عنوان|برچسب/i, Tag],
  [/number|شماره|عدد/i, Hash],
  [/file|document|فایل|سند/i, FileText],
];

export function fieldIcon(label: string): LucideIcon | null {
  const words = label.replace(/ي/g, "ی").replace(/ك/g, "ک");
  const fit = (list: typeof asks) => list.find(([test]) => test.test(words))?.[1];
  return fit(asks) ?? topicIcon(words) ?? fit(wide) ?? null;
}

/** The small sign in front of a field's label. Decoration only: the words carry the meaning. `false` leaves it out. */
export function FieldSign({ label, icon, spaced }: { label: ReactNode; icon?: ReactNode | false; spaced?: boolean }) {
  const Sign = icon === undefined ? fieldIcon(wordsOf(label)) : null;
  const sign = Sign ? <Sign size={16} /> : icon;
  if (!sign) return null;
  return (
    <span
      aria-hidden
      data-slot="field-sign"
      className="inline-flex"
      style={{
        flexShrink: 0,
        opacity: 0.62,
        verticalAlign: "-0.15em",
        marginInlineEnd: spaced ? "0.375rem" : undefined,
      }}
    >
      {sign}
    </span>
  );
}
