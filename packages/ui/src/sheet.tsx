"use client";

import { X } from "lucide-react";
import { Dialog as SheetPrimitive } from "radix-ui";
import type { ComponentProps } from "react";
import { Button } from "./button";
import { cn } from "./lib/cn";
import { useUI } from "./provider";

export const Sheet = SheetPrimitive.Root;
export const SheetTrigger = SheetPrimitive.Trigger;
export const SheetClose = SheetPrimitive.Close;
export const SheetTitle = SheetPrimitive.Title;
export const SheetDescription = SheetPrimitive.Description;

/**
 * Side drawer that opens from the inline-start edge (right in RTL) — the mobile navigation, filters
 * and record details on small screens. `side="end"` opens from the other edge.
 */
export function SheetContent({
  className,
  children,
  side = "start",
  ...props
}: ComponentProps<typeof SheetPrimitive.Content> & { side?: "start" | "end" | "bottom" }) {
  const { t } = useUI();
  return (
    <SheetPrimitive.Portal>
      <SheetPrimitive.Overlay className="fixed inset-0 z-50 bg-ink-950/50 data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in" />
      <SheetPrimitive.Content
        className={cn(
          "fixed z-50 flex flex-col bg-surface text-fg shadow-pop focus-visible:outline-none",
          side === "start" &&
            "inset-y-0 start-0 w-[min(20rem,88vw)] border-e border-line data-[state=closed]:animate-sheet-out data-[state=open]:animate-sheet-in [--sheet-dir:-1] rtl:[--sheet-dir:1]",
          side === "end" &&
            "inset-y-0 end-0 w-[min(28rem,92vw)] border-s border-line data-[state=closed]:animate-sheet-out data-[state=open]:animate-sheet-in [--sheet-dir:1] rtl:[--sheet-dir:-1]",
          side === "bottom" &&
            "inset-x-0 bottom-0 max-h-[85dvh] rounded-t-card border-t border-line data-[state=closed]:animate-fade-out data-[state=open]:animate-rise",
          className,
        )}
        {...props}
      >
        <SheetPrimitive.Close asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            className="absolute end-3 top-3 z-10 text-muted"
            aria-label={t("close")}
          >
            <X />
          </Button>
        </SheetPrimitive.Close>
        {children}
      </SheetPrimitive.Content>
    </SheetPrimitive.Portal>
  );
}
