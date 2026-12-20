"use client";

import { useEffect, useRef, useState } from "react";

const messages = {
  en: {
    unavailable: "Choose an editable text field before drafting.",
    composing: "Finish typing before drafting.",
    changed: "Your form changed while the draft was being written. Your text was kept.",
    long: "The draft is too long for this field. Your text was kept.",
    multiline: "This field accepts a single line. Your text was kept.",
  },
  fa: {
    unavailable: "برای نوشتن پیش‌نویس، یک کادر متنی قابل ویرایش انتخاب کنید.",
    composing: "ابتدا نوشتن متن را تمام کنید.",
    changed: "هنگام نوشتن پیش‌نویس فرم تغییر کرد. متن شما حفظ شد.",
    long: "پیش‌نویس برای این کادر طولانی است. متن شما حفظ شد.",
    multiline: "این کادر فقط یک سطر می‌پذیرد. متن شما حفظ شد.",
  },
};

type TextField = HTMLTextAreaElement | HTMLInputElement;

/** A delayed draft belongs to the same editable field and the same form revision. */
export function useDraftField(target: string, locale: "en" | "fa") {
  const holder = useRef<HTMLSpanElement>(null);
  const pending = useRef<{ field: TextField; value: string } | null>(null);
  const composing = useRef<EventTarget | null>(null);
  const [warning, warn] = useState<keyof typeof messages.en | null>(null);

  useEffect(() => {
    const form = holder.current?.closest("form");
    if (!form) return;
    const changed = () => { pending.current = null; };
    const start = (event: Event) => { composing.current = event.target; changed(); };
    const end = () => { composing.current = null; changed(); };
    form.addEventListener("input", changed);
    form.addEventListener("change", changed);
    form.addEventListener("compositionstart", start);
    form.addEventListener("compositionend", end);
    form.addEventListener("reset", end);
    return () => {
      end();
      form.removeEventListener("input", changed);
      form.removeEventListener("change", changed);
      form.removeEventListener("compositionstart", start);
      form.removeEventListener("compositionend", end);
      form.removeEventListener("reset", end);
    };
  }, [target]);

  function editable() {
    const field = holder.current?.closest("form")?.elements.namedItem(target);
    if (!(field instanceof HTMLTextAreaElement || (field instanceof HTMLInputElement &&
      (field.type === "text" || field.type === "search")))) return null;
    return field.readOnly || field.matches(":disabled") ? null : field;
  }

  function begin() {
    pending.current = null;
    if (composing.current instanceof Element && composing.current.isConnected) {
      warn("composing");
      return false;
    }
    const field = editable();
    if (!field) {
      warn("unavailable");
      return false;
    }
    warn(null);
    pending.current = { field, value: field.value };
    return true;
  }

  function write(text: string) {
    const snapshot = pending.current;
    pending.current = null;
    const field = editable();
    if (!field) return warn("unavailable");
    if (!snapshot || field !== snapshot.field || field.value !== snapshot.value) return warn("changed");
    if (field.maxLength >= 0 && text.length > field.maxLength) return warn("long");
    if (field instanceof HTMLInputElement && /[\r\n]/.test(text)) return warn("multiline");
    const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), "value")?.set;
    if (!setter) return warn("unavailable");
    setter.call(field, text);
    field.dispatchEvent(new Event("input", { bubbles: true }));
    if (holder.current?.contains(document.activeElement)) field.focus();
  }

  return { holder, begin, write, warning: warning ? messages[locale][warning] : "" };
}
