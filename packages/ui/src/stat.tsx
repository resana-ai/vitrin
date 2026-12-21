import { TrendingDown, TrendingUp } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { Sparkline } from "./chart";
import { IconTile } from "./icon-tile";
import { cn } from "./lib/cn";

export interface StatProps {
  label: ReactNode;
  /** Pre-formatted value (Persian digits…). */
  value: ReactNode;
  /** Unit printed small after the value, e.g. "تومان" or "٪". */
  unit?: ReactNode;
  /** Change versus the previous period, as a ratio (0.12 = +12%). */
  delta?: number;
  deltaText?: string;
  /** Whether an increase is good (most KPIs) or bad (no-show rate, cost per hire). */
  goodWhen?: "up" | "down";
  hint?: ReactNode;
  icon?: ReactNode;
  trend?: number[];
  className?: string;
}

const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";

/** A plain whole number under a thousand counts up to its value; anything else is shown as given. */
function countUp(value: ReactNode): ReactNode {
  if (typeof value !== "string" && typeof value !== "number") return value;
  const text = String(value);
  if (!/^[0-9۰-۹]{1,3}$/.test(text)) return value;
  const persian = /[۰-۹]/.test(text);
  const number = Number([...text].map((digit) => (PERSIAN_DIGITS.includes(digit) ? PERSIAN_DIGITS.indexOf(digit) : digit)).join(""));
  if (number < 1) return value;
  return (
    <span className="count-up" data-digits={persian ? "fa" : "en"} style={{ "--count-to": number } as CSSProperties}>
      <span className="sr-only">{text}</span>
      <span aria-hidden className="count-up-digits" />
    </span>
  );
}

/** KPI tile for dashboards. */
export function Stat({
  label,
  value,
  unit,
  delta,
  deltaText,
  goodWhen = "up",
  hint,
  icon,
  trend,
  className,
}: StatProps) {
  const up = (delta ?? 0) >= 0;
  const good = goodWhen === "up" ? up : !up;
  return (
    <div
      data-slot="stat"
      className={cn("flex flex-col gap-3 rounded-card border border-line bg-surface p-5", className)}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="eyebrow text-muted">{label}</p>
        {icon ? (
          <IconTile size="sm" soft>
            {icon}
          </IconTile>
        ) : null}
      </div>
      <div className="flex items-end justify-between gap-3">
        <p className="tabular flex min-w-0 flex-wrap items-baseline gap-x-1.5 text-[2rem] font-semibold leading-none tracking-[-0.03em]">
          <span className="truncate">{countUp(value)}</span>
          {unit ? <span className="text-sm font-medium text-muted">{unit}</span> : null}
        </p>
        {trend && trend.length > 1 ? <Sparkline values={trend} className="h-8 w-24" /> : null}
      </div>
      {delta !== undefined || hint ? (
        <div className="flex items-center gap-2 text-xs">
          {delta !== undefined ? (
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-[0.4375rem] px-1.5 py-0.5 font-semibold",
                good ? "bg-success-soft text-success-fg" : "bg-danger-soft text-danger-fg",
              )}
            >
              {up ? <TrendingUp aria-hidden className="size-3.5" /> : <TrendingDown aria-hidden className="size-3.5" />}
              {deltaText}
            </span>
          ) : null}
          {hint ? <span className="text-muted">{hint}</span> : null}
        </div>
      ) : null}
    </div>
  );
}
