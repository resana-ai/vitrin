import type { ReactNode } from "react";
import { cn } from "./lib/cn";

/**
 * Small, dependency-free charts. Series colours follow the handbook order (§8.1):
 * sky, copper, violet, red-copper, then 60% tints. Colour never carries meaning alone — every chart
 * prints its labels and values and exposes the data as a table to screen readers.
 */
export const CHART_COLORS = [
  "var(--color-sky)",
  "var(--color-copper)",
  "var(--color-violet)",
  "var(--color-red-copper)",
  "rgb(56 189 248 / 0.6)",
  "rgb(255 154 77 / 0.6)",
  "rgb(139 92 246 / 0.6)",
  "rgb(255 92 71 / 0.6)",
] as const;

export function chartColor(index: number): string {
  return CHART_COLORS[index % CHART_COLORS.length] as string;
}

export interface Datum {
  label: ReactNode;
  value: number;
  /** Pre-formatted value for display (Persian digits, %, Toman). */
  display?: ReactNode;
  /** Secondary text under the label. */
  hint?: ReactNode;
}

function DataTable({ caption, data }: { caption: string; data: Datum[] }) {
  return (
    <table className="sr-only">
      <caption>{caption}</caption>
      <tbody>
        {data.map((d, i) => (
          <tr key={i}>
            <th scope="row">{d.label}</th>
            <td>{d.display ?? d.value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Horizontal bars with labels — branches, channels, departments. */
export function BarList({
  data,
  caption,
  max,
  colorByIndex = false,
  className,
}: {
  data: Datum[];
  caption: string;
  max?: number;
  colorByIndex?: boolean;
  className?: string;
}) {
  const top = max ?? Math.max(1, ...data.map((d) => d.value));
  return (
    <figure className={cn("flex flex-col gap-3", className)}>
      <div aria-hidden className="flex flex-col gap-3">
        {data.map((d, i) => (
          <div key={i} className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="truncate">{d.label}</span>
              <span className="tabular shrink-0 font-medium">{d.display ?? d.value}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-surface-2">
              <div
                className={cn("motion-bar h-full rounded-full", !colorByIndex && "bg-product")}
                style={{
                  width: `${d.value > 0 ? Math.max(2, (d.value / top) * 100) : 0}%`,
                  background: colorByIndex ? chartColor(i) : undefined,
                }}
              />
            </div>
            {d.hint ? <span className="text-xs text-muted">{d.hint}</span> : null}
          </div>
        ))}
      </div>
      <DataTable caption={caption} data={data} />
    </figure>
  );
}

/** Funnel: each stage's bar narrows; the conversion from the previous stage is printed. */
export function Funnel({
  stages,
  caption,
  conversionLabel,
  className,
}: {
  stages: Datum[];
  caption: string;
  /** Formats the conversion between consecutive stages, e.g. (r) => formatPercent(r, "fa"). */
  conversionLabel?: (ratio: number) => ReactNode;
  className?: string;
}) {
  const top = Math.max(1, stages[0]?.value ?? 1);
  return (
    <figure className={cn("flex flex-col", className)}>
      <div aria-hidden className="flex flex-col gap-1">
        {stages.map((stage, i) => {
          const prev = i > 0 ? stages[i - 1] : undefined;
          const ratio = prev && prev.value > 0 ? stage.value / prev.value : undefined;
          return (
            <div key={i} className="flex flex-col gap-1.5">
              {ratio !== undefined && conversionLabel ? (
                <span className="flex items-center gap-1.5 text-xs text-muted">
                  <span className="h-3 w-px bg-line-strong" />↓ {conversionLabel(ratio)}
                </span>
              ) : null}
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="truncate">{stage.label}</span>
                <span className="tabular shrink-0 font-bold">{stage.display ?? stage.value}</span>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-surface-2">
                <div
                  className="motion-bar h-full rounded-full transition-[width] duration-500 ease-[var(--ease-flow)]"
                  style={{
                    width: `${stage.value > 0 ? Math.max(2, (stage.value / top) * 100) : 0}%`,
                    background: chartColor(i),
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
      <DataTable caption={caption} data={stages} />
    </figure>
  );
}

/** Vertical columns over time (weeks, months). Labels sit under each column. */
export function ColumnChart({
  data,
  caption,
  height = 160,
  className,
}: {
  data: Datum[];
  caption: string;
  height?: number;
  className?: string;
}) {
  const top = Math.max(1, ...data.map((d) => d.value));
  return (
    <figure className={cn("flex flex-col gap-2", className)}>
      <div aria-hidden className="flex items-end gap-2" style={{ height }}>
        {data.map((d, i) => (
          <div key={i} className="group flex h-full flex-1 flex-col items-center justify-end gap-1">
            <span className="tabular text-xs text-muted opacity-0 transition-opacity group-hover:opacity-100">
              {d.display ?? d.value}
            </span>
            <div
              className="w-full max-w-10 rounded-t-[4px] bg-product opacity-80 transition-opacity group-hover:opacity-100"
              style={{ height: `${d.value > 0 ? Math.max(3, (d.value / top) * 100) : 0}%` }}
            />
          </div>
        ))}
      </div>
      <div aria-hidden className="flex gap-2">
        {data.map((d, i) => (
          <span key={i} className="flex-1 truncate text-center text-xs text-muted">
            {d.label}
          </span>
        ))}
      </div>
      <DataTable caption={caption} data={data} />
    </figure>
  );
}

/** Tiny trend line for stat tiles. Decorative: the tile prints the real number. */
export function Sparkline({ values, className }: { values: number[]; className?: string }) {
  const max = Math.max(...values);
  const min = Math.min(...values);
  const span = max - min || 1;
  const points = values.map((v, i) => `${(i / (values.length - 1)) * 100},${30 - ((v - min) / span) * 26 - 2}`);
  return (
    <svg
      aria-hidden
      viewBox="0 0 100 30"
      preserveAspectRatio="none"
      className={cn("overflow-visible rtl:-scale-x-100", className)}
    >
      <polyline
        points={points.join(" ")}
        fill="none"
        stroke="var(--product)"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

/** Donut for shares (e.g. referral share of hires). */
export function Donut({
  data,
  caption,
  size = 140,
  center,
  className,
}: {
  data: Datum[];
  caption: string;
  size?: number;
  center?: ReactNode;
  className?: string;
}) {
  const total = data.reduce((sum, d) => sum + d.value, 0) || 1;
  const r = 42;
  const c = 2 * Math.PI * r;
  const segments = data.map((d, i) => {
    const len = (d.value / total) * c;
    const start = data.slice(0, i).reduce((sum, prev) => sum + (prev.value / total) * c, 0);
    return { len, start };
  });
  return (
    <figure className={cn("flex flex-wrap items-center gap-6", className)}>
      <div className="relative" style={{ width: size, height: size }}>
        <svg aria-hidden viewBox="0 0 100 100" className="-rotate-90">
          <circle cx="50" cy="50" r={r} fill="none" stroke="var(--surface-2)" strokeWidth="12" />
          {segments.map(({ len, start }, i) => (
            <circle
              key={i}
              cx="50"
              cy="50"
              r={r}
              fill="none"
              stroke={chartColor(i)}
              strokeWidth="12"
              strokeDasharray={`${len} ${c - len}`}
              strokeDashoffset={-start}
            />
          ))}
        </svg>
        {center ? <div className="absolute inset-0 grid place-items-center text-center">{center}</div> : null}
      </div>
      <ul aria-hidden className="flex flex-col gap-2 text-sm">
        {data.map((d, i) => (
          <li key={i} className="flex items-center gap-2">
            <span className="size-2.5 rounded-full" style={{ background: chartColor(i) }} />
            <span className="text-muted">{d.label}</span>
            <span className="tabular font-medium">{d.display ?? d.value}</span>
          </li>
        ))}
      </ul>
      <DataTable caption={caption} data={data} />
    </figure>
  );
}
