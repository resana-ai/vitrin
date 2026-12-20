"use client";

import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { type KeyboardEvent, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Button } from "./button";
import { controlClass } from "./input";
import { cn } from "./lib/cn";
import { formatDate, localizeDigits } from "./lib/format";
import {
  isoToJalali,
  JALALI_MONTHS_EN,
  JALALI_MONTHS_FA,
  jalaliMonthLength,
  jalaliToIso,
  jalaliWeekday,
  todayIsoInTehran,
  WEEKDAYS_EN,
  WEEKDAYS_FA,
} from "./lib/jalali";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";
import { useUI } from "./provider";

function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function weekdayOf(iso: string): number {
  const { jy, jm, jd } = isoToJalali(iso);
  return jalaliWeekday(jy, jm, jd);
}

function addMonths(jy: number, jm: number, delta: number): { jy: number; jm: number } {
  const index = jy * 12 + (jm - 1) + delta;
  return { jy: Math.floor(index / 12), jm: (index % 12) + 1 };
}

export interface JalaliCalendarProps {
  /** Selected date, ISO calendar date (YYYY-MM-DD). */
  value?: string | null;
  onSelect: (iso: string) => void;
  min?: string;
  max?: string;
  isDateDisabled?: (iso: string) => boolean;
  /** Official holidays (from Core reference data) shown like Fridays. */
  holidays?: readonly string[];
  /** Today in Asia/Tehran unless overridden (tests, demos). */
  today?: string;
}

/** Jalali month grid; the week starts on Saturday and Friday is the weekend. Fully keyboard operable. */
export function JalaliCalendar({
  value,
  onSelect,
  min,
  max,
  isDateDisabled,
  holidays,
  today: todayProp,
}: JalaliCalendarProps) {
  const { locale, dir, t } = useUI();
  const today = todayProp ?? todayIsoInTehran();
  const initial = value ?? today;
  const [focused, setFocused] = useState(initial);
  const [view, setView] = useState(() => {
    const j = isoToJalali(initial);
    return { jy: j.jy, jm: j.jm };
  });
  const grid = useRef<HTMLDivElement>(null);
  const keyboardMove = useRef(false);

  // Move DOM focus after React commits the new month, so a fast Enter never hits an unmounted day.
  useLayoutEffect(() => {
    if (!keyboardMove.current) return;
    keyboardMove.current = false;
    grid.current?.querySelector<HTMLButtonElement>(`[data-iso="${focused}"]`)?.focus();
  }, [focused, view]);
  const months = locale === "fa" ? JALALI_MONTHS_FA : JALALI_MONTHS_EN;
  const weekdays = locale === "fa" ? WEEKDAYS_FA : WEEKDAYS_EN;
  const holidaySet = useMemo(() => new Set(holidays ?? []), [holidays]);

  const disabled = (iso: string) =>
    (min !== undefined && iso < min) || (max !== undefined && iso > max) || (isDateDisabled?.(iso) ?? false);

  const length = jalaliMonthLength(view.jy, view.jm);
  const lead = jalaliWeekday(view.jy, view.jm, 1);
  const cells: (string | null)[] = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length }, (_, i) => jalaliToIso(view.jy, view.jm, i + 1)),
  ];
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks = Array.from({ length: cells.length / 7 }, (_, w) => cells.slice(w * 7, w * 7 + 7));

  const moveFocus = (iso: string) => {
    keyboardMove.current = true;
    setFocused(iso);
    const j = isoToJalali(iso);
    if (j.jy !== view.jy || j.jm !== view.jm) setView({ jy: j.jy, jm: j.jm });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const forward = dir === "rtl" ? -1 : 1; // ArrowLeft moves forward in time when reading right-to-left
    const keys: Record<string, () => string> = {
      ArrowRight: () => addDays(focused, forward),
      ArrowLeft: () => addDays(focused, -forward),
      ArrowDown: () => addDays(focused, 7),
      ArrowUp: () => addDays(focused, -7),
      PageDown: () => {
        const j = isoToJalali(focused);
        const m = addMonths(j.jy, j.jm, 1);
        return jalaliToIso(m.jy, m.jm, Math.min(j.jd, jalaliMonthLength(m.jy, m.jm)));
      },
      PageUp: () => {
        const j = isoToJalali(focused);
        const m = addMonths(j.jy, j.jm, -1);
        return jalaliToIso(m.jy, m.jm, Math.min(j.jd, jalaliMonthLength(m.jy, m.jm)));
      },
      Home: () => addDays(focused, -weekdayOf(focused)),
      End: () => addDays(focused, 6 - weekdayOf(focused)),
    };
    const next = keys[event.key];
    if (next) {
      event.preventDefault();
      moveFocus(next());
    } else if ((event.key === "Enter" || event.key === " ") && !disabled(focused)) {
      event.preventDefault();
      onSelect(focused);
    }
  };

  const title = `${months[view.jm - 1]} ${localizeDigits(view.jy, locale)}`;
  const Prev = dir === "rtl" ? ChevronRight : ChevronLeft;
  const Next = dir === "rtl" ? ChevronLeft : ChevronRight;

  return (
    <div className="flex w-72 flex-col gap-3">
      <div className="flex items-center justify-between">
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={t("previousMonth")}
          onClick={() => setView((v) => addMonths(v.jy, v.jm, -1))}
        >
          <Prev />
        </Button>
        <p className="text-sm font-bold" aria-live="polite">
          {title}
        </p>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={t("nextMonth")}
          onClick={() => setView((v) => addMonths(v.jy, v.jm, 1))}
        >
          <Next />
        </Button>
      </div>
      <div ref={grid} role="grid" aria-label={title} onKeyDown={onKeyDown} className="flex flex-col gap-1">
        <div role="row" className="grid grid-cols-7">
          {weekdays.map((day, i) => (
            <span
              key={day}
              role="columnheader"
              className={cn("grid h-8 place-items-center text-xs font-medium text-muted", i === 6 && "text-danger-fg")}
            >
              {day}
            </span>
          ))}
        </div>
        {weeks.map((week, w) => (
          <div key={w} role="row" className="grid grid-cols-7 gap-y-1">
            {week.map((iso, i) => {
              if (!iso) return <span key={`blank-${w}-${i}`} role="gridcell" />;
              const isSelected = iso === value;
              const isToday = iso === today;
              const off = disabled(iso);
              const weekend = i === 6 || holidaySet.has(iso);
              return (
                <span key={iso} role="gridcell" aria-selected={isSelected}>
                  <button
                    type="button"
                    data-iso={iso}
                    tabIndex={iso === focused ? 0 : -1}
                    disabled={off}
                    aria-label={formatDate(iso, locale, "full")}
                    aria-current={isToday ? "date" : undefined}
                    onClick={() => onSelect(iso)}
                    onFocus={() => setFocused(iso)}
                    className={cn(
                      "mx-auto grid size-9 place-items-center rounded-full text-sm tabular transition-colors",
                      "hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
                      weekend && !isSelected && "text-danger-fg",
                      isToday && !isSelected && "font-bold ring-1 ring-product ring-inset",
                      isSelected && "bg-product-strong font-bold text-white hover:bg-product-strong",
                      off && "cursor-not-allowed opacity-35 hover:bg-transparent",
                    )}
                  >
                    {localizeDigits(isoToJalali(iso).jd, locale)}
                  </button>
                </span>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

export interface DatePickerProps extends Omit<JalaliCalendarProps, "onSelect"> {
  onChange: (iso: string | null) => void;
  placeholder?: string;
  id?: string;
  disabled?: boolean;
  clearable?: boolean;
  className?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
  "aria-required"?: boolean;
  /** Name of a hidden input carrying the ISO value, for plain <form> submissions. */
  name?: string;
}

/** Jalali date input. Value in and out is an ISO calendar date; display follows the UI locale. */
export function DatePicker({
  value,
  onChange,
  placeholder,
  id,
  disabled,
  clearable = true,
  className,
  name,
  ...rest
}: DatePickerProps) {
  const { locale, t } = useUI();
  const [open, setOpen] = useState(false);
  const requiredId = useId();
  const { "aria-describedby": describedBy, "aria-invalid": invalid, "aria-required": required, ...calendar } = rest;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          disabled={disabled}
          // a button cannot be aria-required, so the word is part of its description
          aria-describedby={[required ? requiredId : "", describedBy].filter(Boolean).join(" ") || undefined}
          aria-invalid={invalid}
          aria-haspopup="dialog"
          className={cn(
            controlClass,
            "inline-flex h-10 items-center justify-between gap-2 px-3 text-sm",
            !value && "text-muted",
            className,
          )}
        >
          <span className="truncate">{value ? formatDate(value, locale, "long") : (placeholder ?? t("pickDate"))}</span>
          <CalendarDays aria-hidden className="size-4 shrink-0 text-muted" />
        </button>
      </PopoverTrigger>
      {required ? (
        <span id={requiredId} hidden>
          {t("required")}
        </span>
      ) : null}
      {name ? <input type="hidden" name={name} value={value ?? ""} /> : null}
      <PopoverContent className="w-auto p-4" align="start">
        <JalaliCalendar
          value={value}
          onSelect={(iso) => {
            onChange(iso);
            setOpen(false);
          }}
          {...calendar}
        />
        <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              onChange(todayIsoInTehran());
              setOpen(false);
            }}
          >
            {t("today")}
          </Button>
          {clearable && value ? (
            <Button
              variant="ghost"
              size="sm"
              className="text-muted"
              onClick={() => {
                onChange(null);
                setOpen(false);
              }}
            >
              {t("clear")}
            </Button>
          ) : null}
        </div>
      </PopoverContent>
    </Popover>
  );
}
