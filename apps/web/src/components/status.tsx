import { Badge, type BadgeTone } from "@resana/ui/badge";
import { useTranslations } from "next-intl";

const TONES: Record<string, BadgeTone> = {
  pending: "warning",
  queued: "info",
  running: "info",
  parsing: "info",
  scanning: "info",
  readerUnavailable: "warning",
  ready: "warning",
  open: "warning",
  suspended: "danger",
  failed: "danger",
  new: "warning",
  confirmed: "product",
  applied: "product",
  published: "product",
  unlisted: "product",
  active: "product",
  answered: "product",
};

/** A status as a badge with its Persian or English label; waiting is a warning, an ending is neutral. */
export function Status({ value }: { value: string }) {
  const t = useTranslations("status");
  return (
    <Badge tone={TONES[value] ?? "neutral"} dot>
      {t.has(value) ? t(value) : value}
    </Badge>
  );
}
