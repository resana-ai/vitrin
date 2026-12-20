import { type ReactNode, useId } from "react";
import { cn } from "./lib/cn";

export interface ProgressProps {
  /** 0–100 */
  value: number;
  /** Shown above the bar and read out as its name. */
  label?: ReactNode;
  /** The bar's name for screen readers when there is no visible label. */
  "aria-label"?: string;
  /** Text shown at the end (e.g. "۳ از ۸"). */
  valueText?: string;
  size?: "sm" | "md";
  className?: string;
}

/** Progress bar in the copper → blue flow, running with the reading direction. */
export function Progress({ value, label, "aria-label": ariaLabel, valueText, size = "md", className }: ProgressProps) {
  const clamped = Math.max(0, Math.min(100, value));
  const labelId = useId();
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      {label || valueText ? (
        <div className="flex items-center justify-between gap-3 text-xs">
          {label ? (
            <span id={labelId} className="font-medium text-fg">
              {label}
            </span>
          ) : (
            <span />
          )}
          {valueText ? <span className="tabular text-muted">{valueText}</span> : null}
        </div>
      ) : null}
      <div
        role="progressbar"
        aria-labelledby={label ? labelId : undefined}
        aria-label={label ? undefined : ariaLabel}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(clamped)}
        aria-valuetext={valueText}
        className={cn("w-full overflow-hidden rounded-full bg-surface-2", size === "sm" ? "h-1.5" : "h-2.5")}
      >
        <div
          className="motion-bar h-full rounded-full bg-product transition-[width] duration-300 ease-[var(--ease-flow)]"
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}

/** Circular progress for compact dashboards (e.g. onboarding completion). */
export function ProgressRing({ value, size = 56, label }: { value: number; size?: number; label?: string }) {
  const clamped = Math.max(0, Math.min(100, value));
  const gradientId = `ring${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const stroke = 6;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped)}
      aria-label={label}
      className="-rotate-90 rtl:-scale-y-100"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="var(--color-copper)" />
          <stop offset="0.33" stopColor="var(--color-red-copper)" />
          <stop offset="0.67" stopColor="var(--color-violet)" />
          <stop offset="1" stopColor="var(--color-sky)" />
        </linearGradient>
      </defs>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-2)" strokeWidth={stroke} />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={`url(#${gradientId})`}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - clamped / 100)}
      />
    </svg>
  );
}
