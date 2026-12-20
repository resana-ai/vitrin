"use client";

import { RadioGroup as RadioPrimitive } from "radix-ui";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "./lib/cn";

export interface RadioOption {
  value: string;
  label: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
}

/** Radio list; `variant="cards"` renders large tappable cards (mobile apply flows). */
export function RadioGroup({
  options,
  variant = "list",
  className,
  ...props
}: Omit<ComponentProps<typeof RadioPrimitive.Root>, "children"> & {
  options: RadioOption[];
  variant?: "list" | "cards";
}) {
  return (
    <RadioPrimitive.Root
      className={cn(variant === "cards" ? "grid gap-2 sm:grid-cols-2" : "flex flex-col gap-3", className)}
      {...props}
    >
      {options.map((option) => (
        <label
          key={option.value}
          className={cn(
            "group flex cursor-pointer items-start gap-3",
            variant === "cards" &&
              "rounded-control border border-line-strong bg-surface p-4 transition-colors hover:bg-surface-2 has-[[data-state=checked]]:border-product has-[[data-state=checked]]:bg-product-soft",
            option.disabled && "cursor-not-allowed opacity-50",
          )}
        >
          <RadioPrimitive.Item
            value={option.value}
            disabled={option.disabled}
            className={cn(
              "mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border border-line-strong bg-surface",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[state=checked]:border-fg",
            )}
          >
            <RadioPrimitive.Indicator className="size-2.5 rounded-full bg-fg" />
          </RadioPrimitive.Item>
          <span className="flex flex-col gap-0.5">
            <span className="text-sm font-medium">{option.label}</span>
            {option.description ? <span className="text-xs text-muted">{option.description}</span> : null}
          </span>
        </label>
      ))}
    </RadioPrimitive.Root>
  );
}
