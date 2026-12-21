import type { ComponentProps } from "react";
import { cn } from "./lib/cn";

/** Skeletons take the shape of the real content (handbook §7.9), never a generic spinner. */
export function Skeleton({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden
      className={cn(
        "animate-shimmer rounded-control bg-[length:200%_100%]",
        "bg-[linear-gradient(90deg,var(--surface-2)_25%,var(--sunken)_50%,var(--surface-2)_75%)]",
        className,
      )}
      {...props}
    />
  );
}

/** A table-shaped skeleton: header + rows with uneven column widths. */
export function SkeletonTable({ rows = 6, columns = 4, label }: { rows?: number; columns?: number; label?: string }) {
  const widths = ["w-2/5", "w-1/4", "w-1/5", "w-1/6", "w-1/3", "w-1/4"];
  return (
    <div role="status" aria-live="polite" className="overflow-hidden rounded-card border border-line bg-surface">
      {label ? <span className="sr-only">{label}</span> : null}
      <div className="flex gap-4 border-b border-line px-5 py-3.5">
        {Array.from({ length: columns }, (_, i) => (
          <Skeleton key={i} className={cn("h-3", widths[i % widths.length])} />
        ))}
      </div>
      {Array.from({ length: rows }, (_, r) => (
        <div key={r} className="flex items-center gap-4 border-b border-line px-5 py-4 last:border-0">
          {Array.from({ length: columns }, (_, c) => (
            <Skeleton key={c} className={cn("h-4", widths[(r + c) % widths.length])} />
          ))}
        </div>
      ))}
    </div>
  );
}

export function SkeletonCards({ count = 3, label }: { count?: number; label?: string }) {
  return (
    <div role="status" aria-live="polite" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {label ? <span className="sr-only">{label}</span> : null}
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex flex-col gap-3 rounded-card border border-line bg-surface p-5">
          <Skeleton className="size-10 rounded-full" />
          <Skeleton className="h-4 w-3/5" />
          <Skeleton className="h-3 w-4/5" />
          <Skeleton className="h-3 w-2/5" />
        </div>
      ))}
    </div>
  );
}
