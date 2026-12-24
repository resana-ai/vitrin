"use client";

import { Field } from "@resana/ui/field";
import { Input, Textarea } from "@resana/ui/input";
import { DatePicker } from "@resana/ui/date-picker";
import { NativeSelect } from "@resana/ui/select";
import { useLocale } from "next-intl";
import { type ComponentProps, type ReactNode, useState } from "react";
import { useFieldError } from "./action-form";

type Base = { label: ReactNode; hint?: ReactNode; name: string; field?: string; className?: string };

const persian = (value: string) => value.replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]!);

/** A one-line field. Numbers stand in the digits of the page's language; the server reads both kinds. */
export function LineInput({ type, defaultValue, min, max, ...props }: ComponentProps<typeof Input>) {
  const fa = useLocale() === "fa";
  const number = type === "number" || (props.inputMode === "numeric" && !props.ltr);
  if (!number || !fa) return <Input type={type} min={min} max={max} defaultValue={defaultValue} {...props} />;
  const said = typeof defaultValue === "number" ? defaultValue.toLocaleString("en").replaceAll(",", "٬") : defaultValue;
  return <Input {...props} inputMode="numeric" defaultValue={said === undefined ? undefined : persian(String(said))} />;
}

/** A labelled input that shows what the API rejected; `field` is the API's name when it differs. */
export function TextField({ label, hint, field, className, ...props }: Base & Omit<ComponentProps<typeof Input>, "name" | "className">) {
  const error = useFieldError(field ?? props.name);
  return (
    <Field label={label} hint={hint} error={error} required={props.required} className={className}>
      <LineInput {...props} />
    </Field>
  );
}

export function AreaField({ label, hint, field, className, ...props }: Base & Omit<ComponentProps<typeof Textarea>, "name" | "className">) {
  const error = useFieldError(field ?? props.name);
  return (
    <Field label={label} hint={hint} error={error} required={props.required} className={className}>
      <Textarea {...props} />
    </Field>
  );
}

export function SelectField({
  label,
  hint,
  field,
  className,
  options,
  ...props
}: Base & Omit<ComponentProps<typeof NativeSelect>, "name" | "className" | "children"> & { options: { value: string; label: string }[] }) {
  const error = useFieldError(field ?? props.name);
  return (
    <Field label={label} hint={hint} error={error} required={props.required} className={className}>
      <NativeSelect {...props}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </NativeSelect>
    </Field>
  );
}

/** A Jalali (or Gregorian, in English) date sent with the form as an ISO date. */
export function DateField({ label, hint, name, field, className, defaultValue = null }: Base & { defaultValue?: string | null }) {
  const [value, setValue] = useState<string | null>(defaultValue);
  const error = useFieldError(field ?? name);
  return (
    <Field label={label} hint={hint} error={error} className={className}>
      <DatePicker name={name} value={value} onChange={setValue} />
    </Field>
  );
}
