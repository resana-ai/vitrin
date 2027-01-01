"use client";

import { Button } from "@resana/ui/button";
import { Card } from "@resana/ui/card";
import { ConfirmDialog } from "@resana/ui/dialog";
import { FileDrop } from "@resana/ui/file-drop";
import { SectionTitle } from "@resana/ui/section-title";
import { Segmented } from "@resana/ui/segmented";
import { SwitchField } from "@resana/ui/switch";
import { toast } from "@resana/ui/toast";
import { RefreshCw, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, useTransition } from "react";

interface Photo {
  id: string;
}

/** Portraits the person uploaded. None is on a résumé unless they choose it. */
export function Photos({ chosen, shown, shape, onChoose, onShow, onShape }: { chosen: string | null; shown: boolean; shape: "round" | "square"; onChoose: (id: string | null) => void; onShow: (shown: boolean) => void; onShape: (shape: "round" | "square") => void }) {
  const t = useTranslations("design");
  const common = useTranslations("common");
  const codes = useTranslations("errors.codes");
  const errors = useTranslations("errors");
  const [unavailable, setUnavailable] = useState(false);
  const [attempt, retry] = useState(0);
  const removed = useRef(new Set<string>());
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [asking, setAsking] = useState<string | null>(null);
  const [pending, start] = useTransition();
  useEffect(() => {
    const controller = new AbortController();
    async function read() {
      try {
        const answer = await fetch("/api/photos", { signal: controller.signal });
        if (!answer.ok) throw new Error("Photos unavailable");
        const rows: unknown = await answer.json();
        if (!Array.isArray(rows) || !rows.every((item) => typeof item?.id === "string" && item.id)) {
          throw new Error("Invalid photos");
        }
        if (controller.signal.aborted) return;
        // The initial list may predate an upload or deletion on this same screen.
        const deleted = new Set(removed.current);
        setPhotos((current) => {
          const merged = new Map(current.map((photo) => [photo.id, photo]));
          for (const photo of rows) {
            if (!deleted.has(photo.id)) merged.set(photo.id, photo);
          }
          return [...merged.values()];
        });
        setUnavailable(false);
      } catch {
        if (!controller.signal.aborted) setUnavailable(true);
      }
    }
    void read();
    return () => controller.abort();
  }, [attempt]);
  const say = (code?: string) => {
    toast({ title: code && codes.has(code) ? codes(code, { limit: 0, words: "" }) : t("photoFailed"), tone: "danger" });
  };
  const upload = (file: File | null) => {
    if (!file) return;
    start(async () => {
      const form = new FormData();
      form.set("file", file);
      const answer = await fetch("/api/photos", { method: "POST", body: form }).catch(() => undefined);
      const made = (await answer?.json().catch(() => undefined)) as (Photo & { code?: string }) | undefined;
      if (!answer?.ok || typeof made?.id !== "string" || !made.id) return say(made?.code);
      setPhotos((all) => [made, ...all.filter((photo) => photo.id !== made.id)]);
      onChoose(made.id);
    });
  };
  const remove = (id: string) =>
    start(async () => {
      const answer = await fetch(`/api/photos/${id}`, { method: "DELETE" }).catch(() => undefined);
      setAsking(null);
      if (!answer?.ok) return say();
      removed.current.add(id);
      setPhotos((all) => all.filter((photo) => photo.id !== id));
      if (chosen === id) onChoose(null);
    });
  return (
    <Card className="grid gap-4 p-5">
      <div>
        <SectionTitle className="font-semibold">{t("photo")}</SectionTitle>
        <p className="mt-1 text-sm text-muted">{t("photoHint")}</p>
      </div>
      {unavailable ? (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm">{t("photoListFailed")}</span>
          <Button size="sm" variant="outline" onClick={() => { setUnavailable(false); retry((count) => count + 1); }}>
            <RefreshCw aria-hidden /> {errors("retry")}
          </Button>
        </div>
      ) : null}
      {photos.length ? (
        <ul className="flex flex-wrap gap-3">
          {photos.map((photo, i) => (
            <li key={photo.id} className="grid justify-items-center gap-1">
              <button
                type="button"
                disabled={pending}
                aria-pressed={chosen === photo.id}
                aria-label={t("choosePhoto", { n: i + 1 })}
                onClick={() => onChoose(photo.id)}
                className="overflow-hidden rounded-control border border-line focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-pressed:ring-2 aria-pressed:ring-fg"
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- private: only this person's cookie opens it */}
                <img src={`/api/photos/${photo.id}`} alt="" width={72} height={72} className="size-18 object-cover" />
              </button>
              <ConfirmDialog
                open={asking === photo.id}
                onOpenChange={(open) => setAsking(open ? photo.id : null)}
                trigger={
                  <Button variant="ghost" size="icon-sm" disabled={pending} aria-label={t("deletePhoto", { n: i + 1 })}>
                    <Trash2 aria-hidden />
                  </Button>
                }
                title={t("deletePhotoTitle")}
                description={t("deletePhotoBody")}
                confirmLabel={t("deletePhotoYes")}
                cancelLabel={common("cancel")}
                tone="danger"
                loading={pending}
                onConfirm={() => {
                  if (asking === photo.id) remove(photo.id);
                }}
              />
            </li>
          ))}
        </ul>
      ) : null}
      {pending ? <p className="text-sm text-muted">{common("loading")}</p> : <FileDrop accept=".jpg,.jpeg,.png,.webp" maxBytes={8 * 1024 * 1024} value={null} onChange={upload} onReject={() => toast({ title: t("photoReject"), tone: "danger" })} label={t("photoDrop")} hint={t("photoFormats")} />}
      {chosen ? (
        <>
          <SwitchField label={t("showPhoto")} checked={shown} onCheckedChange={onShow} />
          <Segmented className="justify-self-start" label={t("shape")} value={shape} onValueChange={(value) => onShape(value as "round" | "square")} options={(["round", "square"] as const).map((value) => ({ value, label: t(`shapes.${value}`) }))} />
        </>
      ) : null}
    </Card>
  );
}
