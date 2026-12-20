import type { ComponentProps } from "react";
import { cn } from "./lib/cn";
import { SectionTitle, type SectionTitleProps } from "./section-title";

export interface CardProps extends ComponentProps<"div"> {
  /** `flow` marks the one highlighted card on a screen with the product's accent hairline. */
  tone?: "default" | "flow" | "sunken";
  interactive?: boolean;
}

/**
 * The Resana card: a surface drawn by a hairline, never by a shadow (radius-card). As a grid or flex
 * item it may shrink below its content, so a wide table or strip inside scrolls in its own container
 * instead of widening the page.
 */
export function Card({ className, tone = "default", interactive, ...props }: CardProps) {
  return (
    <div
      data-slot="card"
      className={cn(
        "min-w-0 rounded-card text-fg",
        tone === "default" && "border border-line bg-surface shadow-card",
        tone === "flow" && "border border-product/40 bg-surface shadow-card",
        tone === "sunken" && "bg-sunken",
        interactive && "transition-colors duration-150 hover:border-line-strong hover:bg-surface-2/60",
        className,
      )}
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="card-header"
      className={cn("flex flex-col gap-1 px-5 pt-5 sm:px-6 sm:pt-6", className)}
      {...props}
    />
  );
}

/** `as` keeps the page's heading outline: an `h2` for a card right under the page's `h1`. The words choose a small sign; `icon` sets or removes it. */
export function CardTitle({ as = "h3", className, ...props }: SectionTitleProps) {
  return <SectionTitle as={as} data-slot="card-title" className={cn("text-[0.9375rem] font-semibold", className)} {...props} />;
}

export function CardDescription({ className, ...props }: ComponentProps<"p">) {
  return <p data-slot="card-description" className={cn("text-sm text-muted", className)} {...props} />;
}

export function CardContent({ className, ...props }: ComponentProps<"div">) {
  return <div data-slot="card-content" className={cn("px-5 py-5 sm:px-6", className)} {...props} />;
}

export function CardFooter({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="card-footer"
      className={cn("flex flex-wrap items-center gap-3 border-t border-line px-5 py-4 sm:px-6", className)}
      {...props}
    />
  );
}
