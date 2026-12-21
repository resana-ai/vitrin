import { Check } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "./lib/cn";
import { localizeDigits, type Locale } from "./lib/format";

export interface Step {
  id: string;
  label: ReactNode;
  description?: ReactNode;
}

export interface StepsProps {
  steps: Step[];
  /** Index of the current step (0-based). Steps before it are complete. */
  current: number;
  locale?: Locale;
  orientation?: "horizontal" | "vertical";
  className?: string;
}

/** Multi-step progress for forms like a 2-minute apply or new-hire paperwork. */
export function Steps({ steps, current, locale = "fa", orientation = "horizontal", className }: StepsProps) {
  return (
    <ol
      data-slot="steps"
      className={cn(orientation === "horizontal" ? "flex items-start gap-2" : "flex flex-col gap-4", className)}
    >
      {steps.map((step, i) => {
        const state = i < current ? "done" : i === current ? "current" : "todo";
        return (
          <li
            key={step.id}
            aria-current={state === "current" ? "step" : undefined}
            className={cn("flex min-w-0 gap-3", orientation === "horizontal" ? "flex-1 flex-col" : "items-start")}
          >
            <div className={cn("flex items-center gap-2", orientation === "horizontal" && "w-full")}>
              <span
                className={cn(
                  "grid size-8 shrink-0 place-items-center rounded-full text-sm font-semibold transition-colors",
                  state === "done" && "bg-product-strong text-white",
                  state === "current" && "bg-surface text-product-fg ring-2 ring-product ring-inset",
                  state === "todo" && "border border-line-strong bg-surface text-muted",
                )}
              >
                {state === "done" ? (
                  <Check aria-hidden className="size-4" strokeWidth={2.5} />
                ) : (
                  localizeDigits(i + 1, locale)
                )}
              </span>
              {orientation === "horizontal" && i < steps.length - 1 ? (
                <span
                  aria-hidden
                  className={cn("h-0.5 flex-1 rounded-full", i < current ? "bg-product" : "bg-line-strong")}
                />
              ) : null}
            </div>
            <div className="min-w-0">
              <p className={cn("truncate text-sm font-medium", state === "todo" ? "text-muted" : "text-fg")}>
                {step.label}
              </p>
              {step.description ? <p className="text-xs text-muted">{step.description}</p> : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
