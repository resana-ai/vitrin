"use client";

import { type ClipboardEvent, type KeyboardEvent, useRef } from "react";
import { cn } from "./lib/cn";
import { toLatinDigits } from "./lib/format";

export interface OtpInputProps {
  value: string;
  onChange: (value: string) => void;
  /** Called once all digits are filled (e.g. submit the verification). */
  onComplete?: (value: string) => void;
  length?: number;
  disabled?: boolean;
  invalid?: boolean;
  /** Accessible name of the whole group, e.g. "کد پیامکی ۶ رقمی". */
  label: string;
  id?: string;
}

/**
 * One-time code input (signing, candidate consent, apply). Accepts Persian, Arabic and Latin digits,
 * pastes a whole code at once and supports SMS autofill (autocomplete="one-time-code").
 * Always left-to-right, like the code in the SMS.
 */
export function OtpInput({ value, onChange, onComplete, length = 6, disabled, invalid, label, id }: OtpInputProps) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length }, (_, i) => value[i] ?? "");

  const commit = (next: string) => {
    const clean = toLatinDigits(next).replace(/\D/g, "").slice(0, length);
    onChange(clean);
    if (clean.length === length) onComplete?.(clean);
    return clean;
  };

  const setAt = (index: number, char: string) => {
    const arr = [...digits];
    arr[index] = char;
    return commit(arr.join(""));
  };

  const onKeyDown = (index: number) => (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Backspace" && !digits[index] && index > 0) {
      event.preventDefault();
      setAt(index - 1, "");
      refs.current[index - 1]?.focus();
    } else if (event.key === "ArrowLeft" && index > 0) {
      refs.current[index - 1]?.focus();
    } else if (event.key === "ArrowRight" && index < length - 1) {
      refs.current[index + 1]?.focus();
    }
  };

  const onPaste = (event: ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    const clean = commit(event.clipboardData.getData("text"));
    refs.current[Math.min(clean.length, length - 1)]?.focus();
  };

  return (
    <div role="group" aria-label={label} id={id} dir="ltr" className="flex justify-center gap-2">
      {digits.map((digit, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          value={digit}
          disabled={disabled}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          maxLength={length}
          aria-label={`${label} — ${i + 1}`}
          aria-invalid={invalid || undefined}
          onKeyDown={onKeyDown(i)}
          onPaste={onPaste}
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => {
            const typed = toLatinDigits(e.currentTarget.value).replace(/\D/g, "");
            if (typed.length > 1) {
              // SMS autofill or fast typing lands the whole code in one box
              const clean = commit(typed);
              refs.current[Math.min(clean.length, length - 1)]?.focus();
              return;
            }
            setAt(i, typed);
            if (typed && i < length - 1) refs.current[i + 1]?.focus();
          }}
          className={cn(
            "num-latin size-12 rounded-control border border-line-strong bg-surface text-center text-xl font-bold text-fg",
            "transition-[border-color,box-shadow] focus-visible:border-ring focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/20",
            invalid && "border-danger",
            "disabled:opacity-50",
          )}
        />
      ))}
    </div>
  );
}
