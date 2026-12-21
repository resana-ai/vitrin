import type { ComponentProps, ReactNode } from "react";
import { cn } from "./lib/cn";

/**
 * Scroll container so wide tables never cause page-level horizontal scroll on a 360px phone.
 * The container takes keyboard focus: a table wider than the screen can then be scrolled with the
 * arrow keys even when none of its cells holds a link. A table with an `aria-label` lends the
 * region its name.
 */
export function Table({
  className,
  containerClassName,
  ...props
}: ComponentProps<"table"> & { containerClassName?: string }) {
  const name = props["aria-label"];
  return (
    <div
      data-slot="table-container"
      tabIndex={0}
      role={name ? "region" : undefined}
      aria-label={name}
      className={cn(
        "scrollbar-thin relative w-full overflow-x-auto rounded-card border border-line bg-surface shadow-card",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        containerClassName,
      )}
    >
      <table data-slot="table" className={cn("w-full caption-bottom border-collapse text-sm", className)} {...props} />
    </div>
  );
}

export function THead({ className, ...props }: ComponentProps<"thead">) {
  return (
    <thead
      data-slot="table-header"
      className={cn("bg-surface-2/60 [&_tr]:border-b [&_tr]:border-line", className)}
      {...props}
    />
  );
}

export function TBody({ className, ...props }: ComponentProps<"tbody">) {
  return <tbody data-slot="table-body" className={cn("[&_tr:last-child]:border-0", className)} {...props} />;
}

export function TR({ className, ...props }: ComponentProps<"tr">) {
  return (
    <tr
      data-slot="table-row"
      className={cn(
        "border-b border-line transition-colors hover:bg-surface-2/60 data-[state=selected]:bg-product-soft",
        className,
      )}
      {...props}
    />
  );
}

export function TH({ className, ...props }: ComponentProps<"th">) {
  return (
    <th
      data-slot="table-head"
      className={cn("h-11 whitespace-nowrap px-4 text-start align-middle text-xs font-medium text-muted", className)}
      {...props}
    />
  );
}

/** Supplying labels on each cell stacks a wide row into readable fields on phones.
 * The real header stays in the accessibility tree. The repeated visual label is decorative. */
export function TD({ className, mobileLabel, children, ...props }: ComponentProps<"td"> & { mobileLabel?: ReactNode }) {
  return (
    <td data-slot="table-cell" className={cn("px-4 py-3.5 align-middle", className)} {...props}>
      {mobileLabel === undefined ? children : (
        <>
          {mobileLabel != null ? <span data-slot="mobile-label" aria-hidden="true">{mobileLabel}</span> : null}
          <div data-slot="mobile-value">{children}</div>
        </>
      )}
    </td>
  );
}

export function TableCaption({ className, ...props }: ComponentProps<"caption">) {
  return <caption data-slot="table-caption" className={cn("px-4 py-3 text-sm text-muted", className)} {...props} />;
}
