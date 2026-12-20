import { type ComponentProps, isValidElement, type ReactNode } from "react";
import { cn } from "./lib/cn";
import { topicIcon } from "./topics";

/** The plain words of a heading, when it has any. */
export function wordsOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(wordsOf).join(" ");
  if (isValidElement<{ children?: ReactNode }>(node)) return wordsOf(node.props.children);
  return "";
}

export interface SectionTitleProps extends ComponentProps<"h2"> {
  as?: "h2" | "h3" | "h4";
  /** `false` leaves the sign out, for example over somebody's name. Without it the words choose one. */
  icon?: ReactNode | false;
}

/** A heading inside a page or a card, with a small sign of what it is about. The sign is decoration: the words carry the meaning. */
export function SectionTitle({ as: Heading = "h2", icon, className, children, ...props }: SectionTitleProps) {
  const Sign = icon === undefined ? topicIcon(wordsOf(children)) : null;
  const sign = Sign ? <Sign aria-hidden /> : icon;
  return (
    <Heading data-slot="section-title" data-signed={sign ? "" : undefined} className={cn("section-title", className)} {...props}>
      {sign ? <span aria-hidden className="section-sign">{sign}</span> : null}
      {sign ? <span className="min-w-0">{children}</span> : children}
    </Heading>
  );
}
