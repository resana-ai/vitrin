import type { CSSProperties, ReactNode } from "react";
import { cn } from "./lib/cn";

export type TileTone = "accent" | "ai" | "neutral" | "success" | "copper" | "violet" | "danger";

export function IconTile({
  tone = "accent",
  size = "md",
  soft = false,
  color,
  className,
  children,
}: {
  tone?: TileTone;
  size?: "sm" | "md" | "lg";
  soft?: boolean;
  color?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      aria-hidden
      data-tone={tone}
      data-size={size}
      data-variant={soft ? "soft" : undefined}
      className={cn("icon-tile", className)}
      style={color ? ({ "--tile-color": color } as CSSProperties) : undefined}
    >
      {children}
    </span>
  );
}
