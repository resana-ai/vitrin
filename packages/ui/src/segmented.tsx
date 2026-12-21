"use client";

import { ToggleGroup } from "radix-ui";
import type { ReactNode } from "react";
import { cn } from "./lib/cn";

export interface SegmentOption {
  value: string;
  label: ReactNode;
  icon?: ReactNode;
}

/** Pill segmented control for view switches (list / board, week / month). */
export function Segmented({
  value,
  onValueChange,
  options,
  label,
  size = "md",
  className,
}: {
  value: string;
  onValueChange: (value: string) => void;
  options: SegmentOption[];
  label: string;
  size?: "sm" | "md";
  className?: string;
}) {
  return (
    <ToggleGroup.Root
      type="single"
      value={value}
      onValueChange={(next) => next && onValueChange(next)}
      aria-label={label}
      className={cn("inline-flex items-center gap-1 rounded-control bg-surface-2 p-1", className)}
    >
      {options.map((option) => (
        <ToggleGroup.Item
          key={option.value}
          value={option.value}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-lg px-3 font-medium text-muted transition-colors [&_svg]:size-4",
            size === "sm" ? "h-7 text-xs" : "h-8 text-sm",
            "hover:text-fg data-[state=on]:bg-surface data-[state=on]:text-fg data-[state=on]:shadow-card",
            "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
          )}
        >
          {option.icon}
          {option.label}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  );
}
