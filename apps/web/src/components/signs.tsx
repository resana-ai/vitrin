import { topicIcon } from "@resana/ui/topics";
import { wordsOf } from "@resana/ui/section-title";
import {
  Archive, ArrowRightLeft, Calculator, CalendarPlus, Check, Clock, CreditCard, Download, FileUp, Link2, Lock, LogIn, type LucideIcon, Megaphone, PencilLine, Play, Plus, RotateCcw, Search, Send,
  Sparkles, Star, Trash2, Undo2, X,
} from "lucide-react";
import type { ReactNode } from "react";

/** What a button does, by the first words written on it. */
const actions: [RegExp, LucideIcon][] = [
  [/^(delete|remove|حذف|پاک)/i, Trash2],
  [/^(cancel|reject|decline|refuse|give up|لغو|رد |رد$|نپذیر|انصراف)/i, X],
  [/^(undo|bring back|restore|برگردان|بازگردان)/i, Undo2],
  [/^(try again|retry|again|دوباره|تلاش)/i, RotateCcw],
  [/^(pay|continue to pay|پرداخت|ادامه و پرداخت)/i, CreditCard],
  [/^(book|reserve|take a seat|رزرو|ثبت‌نام|گرفتن (وقت|نوبت|جا))/i, CalendarPlus],
  [/^(send|submit|ask|message|request|فرستادن|ارسال|بفرست|پرسیدن|پیام|درخواست|سؤال)/i, Send],
  [/^(add|create|make|new|افزودن|اضافه|ساختن|ساخت|جدید)/i, Plus],
  [/^(calculate|محاسبه)/i, Calculator],
  [/^(archive|بایگانی)/i, Archive],
  [/^(close|بستن)/i, Lock],
  [/^(publish|انتشار|منتشر)/i, Megaphone],
  [/^(keep this time|tell me|نگه|خبرم)/i, Clock],
  [/^(download|export|دریافت|خروجی|دانلود)/i, Download],
  [/^(upload|import|بارگذاری|وارد کردن)/i, FileUp],
  [/^(search|find|جست|یافتن|پیدا)/i, Search],
  [/^(join|enter|sign in|ورود|پیوستن)/i, LogIn],
  [/^(start|شروع)/i, Play],
  [/^(edit|change|rename|ویرایش|تغییر)/i, PencilLine],
  [/^(move|transfer|جابه|انتقال)/i, ArrowRightLeft],
  [/^(review|rate|ثبت نظر|امتیاز)/i, Star],
  [/^(suggest|improve|rewrite|match|پیشنهاد|بهتر|بازنویسی)/i, Sparkles],
  [/^(copy link|link|پیوند|لینک)/i, Link2],
  [/^(save|confirm|accept|approve|done|keep|ذخیره|تأیید|تایید|پذیر|قبول|یادم|انجام|ثبت)/i, Check],
];

/** The sign for the words of a button, if there is one. */
function signFor(said: string): ReactNode {
  const Sign = said ? (actions.find(([words]) => words.test(said))?.[1] ?? topicIcon(said)) : undefined;
  return Sign ? <Sign aria-hidden /> : null;
}

/** The words of a button with a sign in front of them; a button that brings its own sign, or no known word, stays as it is. */
export function Signed({ children }: { children: ReactNode }) {
  const said = typeof children === "string" || (Array.isArray(children) && children.every((part) => typeof part === "string")) ? wordsOf(children).trim() : "";
  const sign = signFor(said);
  if (!sign) return children;
  return (
    <>
      {sign}
      {children}
    </>
  );
}
