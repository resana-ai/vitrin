import { type ClassValue, clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Teach tailwind-merge the custom Resana tokens so `cn("rounded-card", "rounded-control")` resolves correctly.
const merge = extendTailwindMerge({
  extend: {
    theme: {
      radius: ["card", "control"],
      shadow: ["glow", "card", "pop"],
      color: [
        "bg",
        "surface",
        "surface-2",
        "sunken",
        "fg",
        "muted",
        "line",
        "line-strong",
        "accent",
        "product",
        "product-fg",
        "product-soft",
        "on-product",
        "success",
        "success-fg",
        "success-soft",
        "warning",
        "warning-fg",
        "warning-soft",
        "danger",
        "danger-fg",
        "danger-soft",
        "info",
        "info-fg",
        "info-soft",
        "ai",
        "ai-fg",
        "ai-soft",
        "copper",
        "red-copper",
        "violet",
        "sky",
        "paper",
      ],
    },
    classGroups: {
      "bg-image": ["bg-flow", "bg-flow-strong", "bg-flow-soft"],
    },
  },
});

/** Merge class names; later Tailwind classes win over earlier conflicting ones. */
export function cn(...inputs: ClassValue[]): string {
  return merge(clsx(inputs));
}
