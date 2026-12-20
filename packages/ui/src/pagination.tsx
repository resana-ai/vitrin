"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "./button";
import { cn } from "./lib/cn";
import { useUI } from "./provider";

/** "Load more" for cursor-paginated lists ({items, next_cursor}, README §7). */
export function LoadMore({
  hasMore,
  loading,
  onLoadMore,
  className,
}: {
  hasMore: boolean;
  loading?: boolean;
  onLoadMore: () => void;
  className?: string;
}) {
  const { t } = useUI();
  return (
    <div className={cn("flex justify-center py-4", className)}>
      {hasMore ? (
        <Button variant="outline" loading={loading} onClick={onLoadMore}>
          {t("loadMore")}
        </Button>
      ) : (
        <p className="text-xs text-muted">{t("noMore")}</p>
      )}
    </div>
  );
}

/**
 * Server-friendly cursor pager: plain links, so it works without JavaScript (handbook §7.8).
 * Apps build hrefs with the next cursor kept in the URL (`?cursor=…`).
 */
export function CursorPager({
  prevHref,
  nextHref,
  prevLabel,
  nextLabel,
  summary,
}: {
  prevHref?: string | null;
  nextHref?: string | null;
  prevLabel: ReactNode;
  nextLabel: ReactNode;
  summary?: ReactNode;
}) {
  const { dir, locale } = useUI();
  const Prev = dir === "rtl" ? ChevronRight : ChevronLeft;
  const Next = dir === "rtl" ? ChevronLeft : ChevronRight;
  return (
    <nav
      data-slot="cursor-pager"
      aria-label={locale === "fa" ? "صفحه‌بندی" : "Pagination"}
      className="flex items-center justify-between gap-3 py-4"
    >
      {prevHref ? (
        <Button asChild variant="outline" size="sm">
          <a href={prevHref} rel="prev">
            <Prev aria-hidden />
            {prevLabel}
          </a>
        </Button>
      ) : (
        <span />
      )}
      {summary ? <p className="text-xs text-muted">{summary}</p> : null}
      {nextHref ? (
        <Button asChild variant="outline" size="sm">
          <a href={nextHref} rel="next">
            {nextLabel}
            <Next aria-hidden />
          </a>
        </Button>
      ) : (
        <span />
      )}
    </nav>
  );
}
