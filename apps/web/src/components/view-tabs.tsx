import { BadgeCheck, Ban, BookOpen, CircleX, Files, Flag, FolderOpen, Hourglass, Inbox, Languages, type LucideIcon, MessageSquareReply, Trash2 } from "lucide-react";
import type { ReactNode } from "react";
import { AppLink } from "./app-link";

const ICONS = new Map<string, LucideIcon>([
  ["mine", Files],
  ["trash", Trash2],
  ["confirmed", BadgeCheck],
  ["pending", Hourglass],
  ["rejected", CircleX],
  ["glossary", BookOpen],
  ["open", Inbox],
  ["answered", MessageSquareReply],
  ["reports", Flag],
  ["suspended", Ban],
  ["fa", Languages],
  ["en", Languages],
]);

/** Use stable view keys so changing the language never changes an action's icon. */
export function ViewTabs({ label, items, current }: { label: string; items: { value: string; label: string; href: string; icon?: ReactNode }[]; current: string }) {
  return (
    <nav aria-label={label} className="mb-5 flex flex-wrap gap-x-1 border-b border-line">
      {items.map((item) => {
        const Icon = ICONS.get(item.value) ?? FolderOpen;
        return (
          <AppLink
            key={item.value}
            href={item.href}
            aria-current={item.value === current ? "page" : undefined}
            className="-mb-px inline-flex min-h-11 min-w-0 items-center gap-1.5 border-b-2 border-transparent px-2 sm:px-3 text-sm font-medium text-muted hover:text-fg aria-[current=page]:border-fg aria-[current=page]:text-fg max-sm:aria-[current=page]:bg-surface-2 [&_svg]:size-4 [&_svg]:shrink-0"
          >
            {item.icon ?? <Icon aria-hidden />}
            <span className="min-w-0 [overflow-wrap:anywhere]">{item.label}</span>
          </AppLink>
        );
      })}
    </nav>
  );
}
