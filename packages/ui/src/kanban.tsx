"use client";

import { MoreHorizontal } from "lucide-react";
import { type ReactNode, useState } from "react";
import { Badge, type BadgeTone } from "./badge";
import { Button } from "./button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "./dropdown-menu";
import { cn } from "./lib/cn";
import { localizeDigits } from "./lib/format";
import { useUI } from "./provider";

export interface KanbanCard {
  id: string;
  content: ReactNode;
  /** Accessible name used in the "move" menu, e.g. the candidate's name or referral id. */
  label: string;
}

export interface KanbanColumn {
  id: string;
  title: ReactNode;
  tone?: BadgeTone;
  cards: KanbanCard[];
  /** Columns that cannot receive cards by drag or menu (e.g. terminal states needing a reason). */
  locked?: boolean;
}

export interface KanbanProps {
  columns: KanbanColumn[];
  /** Move a card; return false to reject (the board stays as it was). */
  onMove?: (cardId: string, toColumnId: string) => void | boolean | Promise<void | boolean>;
  /** Optional per-column footer (e.g. "show more"). */
  footer?: (column: KanbanColumn) => ReactNode;
  emptyText?: ReactNode;
  className?: string;
}

/**
 * Status board for teams without an ATS. Cards move by drag-and-drop (mouse) or by the per-card
 * "move to" menu (keyboard and screen readers), so the board never depends on dragging.
 */
export function Kanban({ columns, onMove, footer, emptyText, className }: KanbanProps) {
  const { locale, t } = useUI();
  const [dragging, setDragging] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);

  return (
    <div className={cn("scrollbar-thin -mx-4 overflow-x-auto px-4 pb-2", className)}>
      <div className="flex min-w-max gap-4">
        {columns.map((column) => (
          <section
            key={column.id}
            aria-label={typeof column.title === "string" ? column.title : column.id}
            onDragOver={(e) => {
              if (!dragging || column.locked) return;
              e.preventDefault();
              setOver(column.id);
            }}
            onDragLeave={() => setOver((cur) => (cur === column.id ? null : cur))}
            onDrop={(e) => {
              e.preventDefault();
              setOver(null);
              const id = e.dataTransfer.getData("text/plain");
              if (id && !column.locked) void onMove?.(id, column.id);
            }}
            className={cn(
              "flex w-72 shrink-0 flex-col gap-3 rounded-card bg-surface-2/70 p-3 transition-colors",
              over === column.id && "bg-product-soft ring-2 ring-product ring-inset",
            )}
          >
            <header className="flex items-center justify-between gap-2 px-1">
              <h3 className="text-sm font-bold">{column.title}</h3>
              <Badge tone={column.tone ?? "neutral"}>{localizeDigits(column.cards.length, locale)}</Badge>
            </header>
            <ol className="flex min-h-16 flex-col gap-2">
              {column.cards.length === 0 && emptyText ? (
                <li className="rounded-control border border-dashed border-line-strong px-3 py-6 text-center text-xs text-muted">
                  {emptyText}
                </li>
              ) : null}
              {column.cards.map((card) => (
                <li
                  key={card.id}
                  draggable={Boolean(onMove)}
                  onDragStart={(e) => {
                    e.dataTransfer.setData("text/plain", card.id);
                    e.dataTransfer.effectAllowed = "move";
                    setDragging(card.id);
                  }}
                  onDragEnd={() => setDragging(null)}
                  className={cn(
                    "group relative rounded-control border border-line bg-surface p-3 shadow-card transition-[opacity,transform] duration-150",
                    onMove && "cursor-grab active:cursor-grabbing",
                    dragging === card.id && "opacity-50",
                  )}
                >
                  {card.content}
                  {onMove ? (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`${t("moveTo")}: ${card.label}`}
                          className="absolute end-1.5 top-1.5 text-muted opacity-70 group-hover:opacity-100 focus-visible:opacity-100"
                        >
                          <MoreHorizontal />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent>
                        <DropdownMenuLabel>{t("moveTo")}</DropdownMenuLabel>
                        {columns
                          .filter((c) => c.id !== column.id && !c.locked)
                          .map((target) => (
                            <DropdownMenuItem key={target.id} onSelect={() => void onMove(card.id, target.id)}>
                              {target.title}
                            </DropdownMenuItem>
                          ))}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  ) : null}
                </li>
              ))}
            </ol>
            {footer ? footer(column) : null}
          </section>
        ))}
      </div>
    </div>
  );
}
