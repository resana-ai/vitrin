import type { ComponentProps } from "react";
import { cn } from "./lib/cn";
import { initials } from "./lib/format";

const SIZES = { xs: "size-6 text-xs", sm: "size-8 text-xs", md: "size-10 text-sm", lg: "size-14 text-lg" };
// Brand tints (copper, violet, sky, red-copper) with text-safe foregrounds in both themes.
const TINTS = [
  "bg-warning-soft text-warning-fg",
  "bg-ai-soft text-ai-fg",
  "bg-info-soft text-info-fg",
  "bg-danger-soft text-danger-fg",
];

function tint(name: string): string {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + (ch.codePointAt(0) ?? 0)) >>> 0;
  return TINTS[hash % TINTS.length] as string;
}

export interface AvatarProps extends Omit<ComponentProps<"span">, "children"> {
  name: string;
  src?: string | null;
  size?: keyof typeof SIZES;
}

/** Image avatar with a deterministic initials fallback in the brand tints. */
export function Avatar({ name, src, size = "md", className, ...props }: AvatarProps) {
  return (
    <span
      data-slot="avatar"
      className={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-bold select-none",
        SIZES[size],
        !src && tint(name),
        className,
      )}
      {...props}
    >
      {src ? (
        <img src={src} alt={name} className="size-full object-cover" loading="lazy" decoding="async" />
      ) : (
        <span aria-label={name} role="img">
          {initials(name)}
        </span>
      )}
    </span>
  );
}

export function AvatarStack({
  names,
  max = 4,
  size = "sm",
}: {
  names: string[];
  max?: number;
  size?: AvatarProps["size"];
}) {
  const shown = names.slice(0, max);
  const rest = names.length - shown.length;
  return (
    <div className="flex items-center -space-x-2">
      {shown.map((name) => (
        <Avatar key={name} name={name} size={size} className="ring-2 ring-surface" />
      ))}
      {rest > 0 ? (
        <span
          className={cn(
            "inline-flex items-center justify-center rounded-full bg-surface-2 text-xs font-bold text-muted ring-2 ring-surface",
            SIZES[size ?? "sm"],
          )}
        >
          +{rest}
        </span>
      ) : null}
    </div>
  );
}
