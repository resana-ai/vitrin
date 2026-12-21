"use client";

import { AlertTriangle, CheckCircle2, Info, X, XCircle } from "lucide-react";
import { Toast as ToastPrimitive } from "radix-ui";
import { type ReactNode, useSyncExternalStore } from "react";
import { cn } from "./lib/cn";
import { useUI } from "./provider";

type Tone = "info" | "success" | "warning" | "danger";

export interface ToastInput {
  title: ReactNode;
  description?: ReactNode;
  tone?: Tone;
  /** e.g. an "Undo" button (handbook: undo within 10 minutes for reversible changes). */
  action?: { label: string; onClick: () => void };
  durationMs?: number;
}

interface ToastItem extends ToastInput {
  id: number;
  open: boolean;
}

let items: ToastItem[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const emit = () => {
  for (const l of listeners) l();
};

/** Show a toast from anywhere (event handlers, mutation callbacks). Returns its id. */
export function toast(input: ToastInput): number {
  const id = nextId++;
  items = [...items.slice(-3), { ...input, id, open: true }];
  emit();
  return id;
}

export function dismissToast(id: number): void {
  items = items.map((t) => (t.id === id ? { ...t, open: false } : t));
  emit();
  setTimeout(() => {
    items = items.filter((t) => t.id !== id);
    emit();
  }, 200);
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const snapshot = () => items;
const empty: ToastItem[] = [];

const TONE: Record<Tone, { icon: typeof Info; className: string }> = {
  info: { icon: Info, className: "text-info-fg" },
  success: { icon: CheckCircle2, className: "text-success-fg" },
  warning: { icon: AlertTriangle, className: "text-warning-fg" },
  danger: { icon: XCircle, className: "text-danger-fg" },
};

/** Mount once in the root layout. Announced politely to screen readers (role="status"). */
export function Toaster() {
  const { t } = useUI();
  const list = useSyncExternalStore(subscribe, snapshot, () => empty);
  return (
    <ToastPrimitive.Provider swipeDirection="up" duration={5000} label={t("notification")}>
      {list.map((item) => {
        const { icon: Icon, className } = TONE[item.tone ?? "info"];
        return (
          <ToastPrimitive.Root
            key={item.id}
            open={item.open}
            duration={item.durationMs}
            onOpenChange={(open) => {
              if (!open) dismissToast(item.id);
            }}
            className={cn(
              "group pointer-events-auto relative flex w-full items-start gap-3 rounded-card border border-line bg-surface p-4 pe-10 shadow-pop",
              "data-[state=closed]:animate-pop-out data-[state=open]:animate-rise data-[swipe=move]:translate-y-[var(--radix-toast-swipe-move-y)]",
            )}
          >
            <Icon aria-hidden className={cn("mt-0.5 size-5 shrink-0", className)} strokeWidth={1.75} />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <ToastPrimitive.Title className="text-sm font-bold">{item.title}</ToastPrimitive.Title>
              {item.description ? (
                <ToastPrimitive.Description className="text-sm text-muted">
                  {item.description}
                </ToastPrimitive.Description>
              ) : null}
              {item.action ? (
                <ToastPrimitive.Action
                  altText={item.action.label}
                  onClick={item.action.onClick}
                  className="mt-2 self-start rounded-lg text-sm font-medium text-accent underline-offset-4 hover:underline"
                >
                  {item.action.label}
                </ToastPrimitive.Action>
              ) : null}
            </div>
            <ToastPrimitive.Close
              aria-label={t("close")}
              className="absolute end-3 top-3 rounded-md p-1 text-muted transition-colors hover:bg-surface-2 hover:text-fg"
            >
              <X aria-hidden className="size-4" />
            </ToastPrimitive.Close>
          </ToastPrimitive.Root>
        );
      })}
      <ToastPrimitive.Viewport
        label={t("notifications")}
        className="fixed inset-x-0 top-0 z-[100] mx-auto flex w-full max-w-md flex-col gap-2 p-4 outline-none sm:top-auto sm:bottom-0 sm:start-0 sm:mx-0"
      />
    </ToastPrimitive.Provider>
  );
}
