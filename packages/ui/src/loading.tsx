import { Spinner } from "./button";
import { cn } from "./lib/cn";
import { AnimatedMark } from "./product-icon";

/** Full-page loading with the animated Resana mark (handbook §8.4); static under reduced motion. */
export function LoadingScreen({ label }: { label: string }) {
  return (
    <div role="status" aria-live="polite" className="grid min-h-[60dvh] place-items-center">
      <div className="flex flex-col items-center gap-4">
        <AnimatedMark size={56} />
        <p className="text-sm text-muted">{label}</p>
      </div>
    </div>
  );
}

export function InlineLoading({ label, className }: { label: string; className?: string }) {
  return (
    <span
      role="status"
      aria-live="polite"
      className={cn("inline-flex items-center gap-2 text-sm text-muted", className)}
    >
      <Spinner />
      {label}
    </span>
  );
}
