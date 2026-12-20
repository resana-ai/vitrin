import type { ReactNode } from "react";
import type { BrandId } from "./brand/products";
import type { IllustrationName } from "./illustration";
import { DeviceArt } from "./iso/device-art";
import { type Device, products } from "./iso/devices";
import { cn } from "./lib/cn";
import { type Locale, localizeDigits } from "./lib/format";
import { wordsOf } from "./section-title";
import { topicDevice } from "./topics";

/** The device for each drawing a page may ask for by name. */
const drawn: Partial<Record<IllustrationName, Device>> = {
  calendar: "meeting", search: "search", people: "people", document: "review", chart: "metrics", plane: "mail", shield: "shield", spark: "agent",
};

export interface EmptyStateProps {
  /** Its own device is drawn when neither the page nor the title says what is missing. */
  product: BrandId;
  title: ReactNode;
  /** "h1" when the message is the whole page. */
  heading?: "h1" | "h2";
  description?: ReactNode;
  /** Primary and secondary actions. */
  actions?: ReactNode;
  /** Optional numbered "how to start" steps. */
  steps?: ReactNode[];
  className?: string;
  compact?: boolean;
  /** Digit style of the step numbers. */
  locale?: Locale;
  art?: IllustrationName;
  /** The isometric device to draw. */
  device?: Device;
}

export function EmptyState({
  product,
  title,
  heading: Heading = "h2",
  description,
  actions,
  steps,
  className,
  compact,
  locale = "fa",
  art,
  device = topicDevice(wordsOf(title)) ?? (art && drawn[art]) ?? products[product] ?? "board",
}: EmptyStateProps) {
  return (
    <div
      data-slot="empty-state"
      className={cn(
        "flex flex-col items-center text-center",
        compact ? "gap-3 px-4 py-8" : "gap-4 px-6 py-12 sm:py-16",
        className,
      )}
    >
      <DeviceArt device={device} className={compact ? "device-art-sm" : ""} />
      <div className="flex max-w-md flex-col gap-1.5">
        <Heading className={cn("font-semibold tracking-display", compact ? "text-base" : "text-lg")}>{title}</Heading>
        {description ? <p className="text-sm text-muted">{description}</p> : null}
      </div>
      {steps && steps.length > 0 ? (
        <ol className="grid w-full max-w-md gap-2 text-start">
          {steps.map((step, i) => (
            <li
              key={i}
              className="flex items-start gap-3 rounded-control border border-line bg-surface px-4 py-3 text-sm"
            >
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-surface-2 text-xs font-semibold text-fg">
                {localizeDigits(i + 1, locale)}
              </span>
              <span className="pt-0.5">{step}</span>
            </li>
          ))}
        </ol>
      ) : null}
      {actions ? <div className="flex flex-wrap items-center justify-center gap-3">{actions}</div> : null}
    </div>
  );
}
