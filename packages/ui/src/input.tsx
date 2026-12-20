import type { ComponentProps } from "react";
import { cn } from "./lib/cn";

export const controlClass = cn(
  "w-full min-w-0 rounded-control border border-line-strong bg-surface text-fg",
  "transition-[border-color,box-shadow] duration-150 ease-out",
  "placeholder:text-muted/80 hover:border-fg/30",
  "focus-visible:border-ring focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/20",
  "aria-invalid:border-danger aria-invalid:focus-visible:ring-danger/20",
  "disabled:cursor-not-allowed disabled:bg-sunken disabled:opacity-60",
);

export interface InputProps extends ComponentProps<"input"> {
  /** Force left-to-right input (phone, IBAN, email, codes) even in RTL forms. */
  ltr?: boolean;
}

export function Input({ className, ltr, type = "text", ...props }: InputProps) {
  const forceLtr = ltr ?? ["email", "tel", "url", "number", "password"].includes(type);
  return (
    <input
      data-slot="input"
      type={type}
      dir={forceLtr ? "ltr" : undefined}
      className={cn(
        controlClass,
        "h-10 px-3 text-sm file:me-3 file:border-0 file:bg-transparent file:font-medium",
        forceLtr && "text-start rtl:text-end",
        className,
      )}
      {...props}
    />
  );
}

export function Textarea({ className, rows = 4, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      rows={rows}
      className={cn(controlClass, "min-h-20 resize-y px-3 py-2 text-sm", className)}
      {...props}
    />
  );
}

export function Label({ className, ...props }: ComponentProps<"label">) {
  return <label data-slot="label" className={cn("text-sm font-medium text-fg", className)} {...props} />;
}
