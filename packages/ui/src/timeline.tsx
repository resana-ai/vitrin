import type { ReactNode } from "react";
import { cn } from "./lib/cn";

export interface TimelineItem {
  id: string;
  title: ReactNode;
  description?: ReactNode;
  /** Pre-formatted time (Jalali, relative…) so the component stays locale-agnostic. */
  time?: ReactNode;
  /** ISO timestamp for the <time> element. */
  datetime?: string;
  tone?: "default" | "product" | "success" | "warning" | "danger" | "ai";
  icon?: ReactNode;
}

const DOT: Record<NonNullable<TimelineItem["tone"]>, string> = {
  default: "bg-surface-2 text-muted",
  product: "bg-product-soft text-product-fg",
  success: "bg-success-soft text-success-fg",
  warning: "bg-warning-soft text-warning-fg",
  danger: "bg-danger-soft text-danger-fg",
  ai: "bg-ai-soft text-ai-fg",
};

/** Status history (who did what, when) — every product has one. */
export function Timeline({ items, className }: { items: TimelineItem[]; className?: string }) {
  return (
    <ol data-slot="timeline" className={cn("relative flex flex-col", className)}>
      {items.map((item, i) => (
        <li key={item.id} className="relative flex gap-4 pb-6 last:pb-0">
          {i < items.length - 1 ? (
            <span
              aria-hidden
              className="absolute start-4 top-9 bottom-1 w-px -translate-x-1/2 bg-line-strong rtl:translate-x-1/2"
            />
          ) : null}
          <span
            className={cn(
              "relative z-10 grid size-8 shrink-0 place-items-center rounded-full ring-4 ring-bg [&_svg]:size-4",
              DOT[item.tone ?? "default"],
            )}
          >
            {item.icon ?? <span className="size-2 rounded-full bg-current" />}
          </span>
          <div className="min-w-0 flex-1 pt-1">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <p className="text-sm font-medium">{item.title}</p>
              {item.time ? (
                <time dateTime={item.datetime} className="text-xs text-muted">
                  {item.time}
                </time>
              ) : null}
            </div>
            {item.description ? <div className="mt-0.5 text-sm text-muted">{item.description}</div> : null}
          </div>
        </li>
      ))}
    </ol>
  );
}
