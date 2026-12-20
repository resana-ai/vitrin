import { ChevronLeft } from "lucide-react";
import type { ReactNode } from "react";
import { RouteTile } from "./app-shell";
import type { Device } from "./iso/devices";
import { cn } from "./lib/cn";
import { PageArt } from "./page-art";

export interface Crumb {
  label: ReactNode;
  href?: string;
}

export interface PageHeaderProps {
  title: ReactNode;
  description?: ReactNode;
  /** Actions on the end side; the primary action goes last. */
  actions?: ReactNode;
  /** Badge or meta row under the title (status, owner, dates). */
  meta?: ReactNode;
  breadcrumbs?: Crumb[];
  /** Render prop for links so apps can pass their locale-aware Link. */
  renderLink?: (crumb: Crumb & { href: string }, children: ReactNode) => ReactNode;
  className?: string;
  /** The device beside the title; the words choose one when it is left out, and `false` keeps the page's own icon. */
  device?: Device | false;
}

export function PageHeader({ title, description, actions, meta, breadcrumbs, renderLink, className, device }: PageHeaderProps) {
  return (
    <header data-slot="page-header" className={cn("flex flex-col gap-4 pb-6", className)}>
      {breadcrumbs && breadcrumbs.length > 0 ? (
        <nav aria-label="breadcrumb">
          <ol className="flex flex-wrap items-center gap-1 text-sm text-muted">
            {breadcrumbs.map((crumb, i) => (
              <li key={i} className="flex items-center gap-1">
                {crumb.href && renderLink ? (
                  renderLink(crumb as Crumb & { href: string }, crumb.label)
                ) : crumb.href ? (
                  <a href={crumb.href} className="rounded-sm hover:text-fg">
                    {crumb.label}
                  </a>
                ) : (
                  <span aria-current="page" className="text-fg">
                    {crumb.label}
                  </span>
                )}
                {i < breadcrumbs.length - 1 ? <ChevronLeft aria-hidden className="size-4 ltr:rotate-180" /> : null}
              </li>
            ))}
          </ol>
        </nav>
      ) : null}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          <PageArt title={title} description={description} device={device} otherwise={<RouteTile className="max-sm:hidden" />} />
          <div className="flex min-w-0 flex-col gap-1.5">
            <h1 className="tracking-display text-2xl font-bold sm:text-[1.75rem]">{title}</h1>
            {description ? <p className="max-w-2xl text-sm text-muted sm:text-base">{description}</p> : null}
            {meta ? <div className="mt-1 flex flex-wrap items-center gap-2">{meta}</div> : null}
          </div>
        </div>
        {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
    </header>
  );
}
