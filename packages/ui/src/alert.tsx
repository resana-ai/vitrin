import { AlertTriangle, CheckCircle2, Info, Sparkles, XCircle } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "./lib/cn";

type Tone = "info" | "success" | "warning" | "danger" | "ai";

const TONE: Record<Tone, { box: string; icon: typeof Info }> = {
  info: { box: "bg-info-soft text-info-fg", icon: Info },
  success: { box: "bg-success-soft text-success-fg", icon: CheckCircle2 },
  warning: { box: "bg-warning-soft text-warning-fg", icon: AlertTriangle },
  danger: { box: "bg-danger-soft text-danger-fg", icon: XCircle },
  ai: { box: "bg-ai-soft text-ai-fg", icon: Sparkles },
};

export interface AlertProps extends Omit<ComponentProps<"div">, "title"> {
  tone?: Tone;
  title?: ReactNode;
  /** Actions shown at the end (e.g. a "Retry" button). */
  action?: ReactNode;
}

/** Inline message. Errors always say what to do next (handbook §7.9). */
export function Alert({ tone = "info", title, action, className, children, ...props }: AlertProps) {
  const { box, icon: Icon } = TONE[tone];
  return (
    <div
      data-slot="alert"
      role={tone === "danger" ? "alert" : "status"}
      className={cn("flex items-start gap-3 rounded-control px-4 py-3 text-sm", box, className)}
      {...props}
    >
      <Icon aria-hidden className="mt-0.5 size-5 shrink-0" strokeWidth={1.75} />
      <div className="min-w-0 flex-1">
        {title ? <p className="font-bold">{title}</p> : null}
        {children ? <div className={cn(title && "mt-0.5", "text-fg/85")}>{children}</div> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
