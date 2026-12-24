import { Card } from "@resana/ui/card";
import { SectionTitle, wordsOf } from "@resana/ui/section-title";
import { topicIcon } from "@resana/ui/topics";
import { ChevronDown } from "lucide-react";
import { createElement, type ReactNode } from "react";

/** The sign that belongs to these words, or nothing. */
function Topic({ of }: { of: ReactNode }) {
  const Sign = topicIcon(wordsOf(of));
  return Sign ? createElement(Sign, { "aria-hidden": true }) : null;
}

export function Section({ icon, title, description, actions, children }: { icon?: ReactNode; title: ReactNode; description?: ReactNode; actions?: ReactNode; children?: ReactNode }) {
  return (
    <Card className="grid content-start gap-4 p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <SectionTitle icon={icon} className="font-semibold">{title}</SectionTitle>
          {description ? <p className="mt-1 text-sm text-muted">{description}</p> : null}
        </div>
        {actions}
      </div>
      {children}
    </Card>
  );
}

/** A secondary action that opens in place; works before any script has loaded. */
export function Disclosure({ icon, title, description, children }: { icon?: ReactNode; title: ReactNode; description?: ReactNode; children: ReactNode }) {
  return (
    <details className="group rounded-card border border-line bg-surface">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-5 py-3 text-sm font-medium [&::-webkit-details-marker]:hidden">
        <span className="flex min-w-0 items-center gap-2 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted">
          {icon ?? <Topic of={title} />}
          <span className="min-w-0">{title}</span>
        </span>
        <ChevronDown aria-hidden className="size-4 shrink-0 text-muted transition-transform group-open:rotate-180" />
      </summary>
      <div className="grid gap-4 border-t border-line p-5">
        {description ? <p className="text-sm text-muted">{description}</p> : null}
        {children}
      </div>
    </details>
  );
}

export function Facts({ items }: { items: [label: ReactNode, value: ReactNode][] }) {
  return (
    <dl className="grid gap-3 text-sm sm:grid-cols-2">
      {items.map(([label, value], index) => (
        <div key={index} className="min-w-0">
          <dt className="flex items-center gap-1.5 text-muted [&_svg]:size-3.5 [&_svg]:shrink-0">
            <Topic of={label} />
            <span className="min-w-0">{label}</span>
          </dt>
          <dd className="mt-0.5 break-words font-medium">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
