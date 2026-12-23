"use client";

import { RotateCcw } from "lucide-react";
import { Alert } from "@resana/ui/alert";
import { Button } from "@resana/ui/button";
import { Skeleton } from "@resana/ui/skeleton";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { PagesView } from "@/components/pages-view";
import { ResumeView } from "@/components/resume-view";
import { hasPages, TEMPLATES, type Preview } from "@/lib/design";
import type { Content, Lang } from "@/lib/resume";

/** Draws the saved résumé again after each save. The last pages stay in view while the next ones are made. */
export function usePreview(id: string, lang: Lang, revision: number) {
  const [found, setFound] = useState<{ id: string; lang: Lang; preview: Preview } | null>(null);
  const [state, setState] = useState<"busy" | "ready" | "failed">("busy");
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    const stop = new AbortController();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- marks the pages as older than the text until the answer is here
    setState("busy");
    fetch(`/api/preview/${id}?lang=${lang}`, { signal: stop.signal })
      .then(async (answer) => {
        if (!answer.ok) throw new Error(String(answer.status));
        const data = (await answer.json()) as Preview;
        if (stop.signal.aborted) return;
        if (!hasPages(data) || !TEMPLATES.includes(data.design?.template) ||
            typeof data.can_fit !== "boolean" || !Array.isArray(data.sections) ||
            !data.sections.every((row) => typeof row?.name === "string" && typeof row.title === "string" && typeof row.hidden === "boolean")) {
          throw new Error("Incomplete saved preview");
        }
        setFound({ id, lang, preview: data });
        setState("ready");
      })
      .catch(() => {
        if (!stop.signal.aborted) setState("failed");
      });
    return () => stop.abort();
  }, [id, lang, revision, turn]);
  const current = found?.id === id && found.lang === lang ? found.preview : null;
  return { preview: current, design: current?.design ?? null, state, again: () => setTurn((n) => n + 1) };
}

export function PreviewPanel({ seen, content, lang }: { seen: ReturnType<typeof usePreview>; content: Content; lang: Lang }) {
  const t = useTranslations("editor");
  if (seen.preview && seen.state !== "failed") return <PagesView pages={seen.preview} lang={lang} busy={seen.state === "busy"} />;
  if (seen.state === "busy") return <Skeleton className="aspect-[210/297] w-full" />;
  // the words are still readable when the pages cannot be drawn
  return (
    <div className="grid gap-4">
      <Alert
        tone="warning"
        title={t("noPages")}
        action={
          <Button size="sm" variant="outline" onClick={seen.again}>
            <RotateCcw aria-hidden /> {t("again")}
          </Button>
        }
      >
        {t("noPagesBody")}
      </Alert>
      <ResumeView content={content} lang={lang} />
    </div>
  );
}
