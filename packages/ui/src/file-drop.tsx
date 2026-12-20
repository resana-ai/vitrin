"use client";

import { FileText, UploadCloud, X } from "lucide-react";
import { type ChangeEvent, type DragEvent, type ReactNode, useId, useState } from "react";
import { Button } from "./button";
import { cn } from "./lib/cn";
import { formatNumber } from "./lib/format";
import { Progress } from "./progress";
import { useUI } from "./provider";

export interface FileDropProps {
  /** e.g. "application/pdf,image/*" */
  accept?: string;
  maxBytes?: number;
  value?: File | null;
  onChange: (file: File | null) => void;
  /** Called with a localized message when a file is rejected (type or size). */
  onReject?: (reason: "type" | "size") => void;
  label?: ReactNode;
  hint?: ReactNode;
  /** Upload progress 0–100 while sending to the presigned URL. */
  progress?: number;
  disabled?: boolean;
  invalid?: boolean;
  id?: string;
}

function accepts(file: File, accept?: string): boolean {
  if (!accept) return true;
  return accept.split(",").some((rule) => {
    const r = rule.trim().toLowerCase();
    if (r.startsWith(".")) return file.name.toLowerCase().endsWith(r);
    if (r.endsWith("/*")) return file.type.startsWith(r.slice(0, -1));
    return file.type === r;
  });
}

/** Drag-and-drop or tap-to-pick single file input (CV, ID card, diploma). */
export function FileDrop({
  accept,
  maxBytes,
  value,
  onChange,
  onReject,
  label,
  hint,
  progress,
  disabled,
  invalid,
  id,
}: FileDropProps) {
  const { locale, t } = useUI();
  const autoId = useId();
  const inputId = id ?? autoId;
  const [over, setOver] = useState(false);

  const take = (file: File | undefined) => {
    if (!file) return;
    if (!accepts(file, accept)) return onReject?.("type");
    if (maxBytes && file.size > maxBytes) return onReject?.("size");
    onChange(file);
  };

  const [mega, kilo] = locale === "fa" ? ["مگابایت", "کیلوبایت"] : ["MB", "KB"];
  const sizeLabel = (bytes: number) =>
    bytes >= 1024 * 1024
      ? `${formatNumber(Math.round((bytes / 1024 / 1024) * 10) / 10, locale)} ${mega}`
      : `${formatNumber(Math.max(1, Math.round(bytes / 1024)), locale)} ${kilo}`;

  if (value) {
    return (
      <div className="flex flex-col gap-2 rounded-control border border-line-strong bg-surface p-3">
        <div className="flex items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-product-soft text-product-fg">
            <FileText aria-hidden className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium" dir="auto">
              {value.name}
            </p>
            <p className="text-xs text-muted">{sizeLabel(value.size)}</p>
          </div>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t("remove")}
            disabled={disabled}
            onClick={() => onChange(null)}
          >
            <X />
          </Button>
        </div>
        {progress !== undefined && progress < 100 ? <Progress value={progress} size="sm" /> : null}
      </div>
    );
  }

  return (
    <label
      htmlFor={inputId}
      onDragOver={(e: DragEvent) => {
        e.preventDefault();
        if (!disabled) setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e: DragEvent) => {
        e.preventDefault();
        setOver(false);
        if (!disabled) take(e.dataTransfer.files[0]);
      }}
      className={cn(
        "flex cursor-pointer flex-col items-center gap-2 rounded-card border-2 border-dashed border-line-strong bg-surface px-6 py-8 text-center transition-colors",
        "hover:border-product hover:bg-product-soft has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
        over && "border-product bg-product-soft",
        invalid && "border-danger",
        disabled && "cursor-not-allowed opacity-50",
      )}
    >
      <span className="grid size-12 place-items-center rounded-full bg-product-soft text-product-fg">
        <UploadCloud aria-hidden className="size-6" />
      </span>
      {label ? <span className="text-sm font-medium">{label}</span> : null}
      <span className="text-sm text-muted">
        {t("dropFile")} <span className="font-medium text-accent underline underline-offset-4">{t("browse")}</span>
      </span>
      {hint || maxBytes ? (
        <span className="text-xs text-muted">
          {hint}
          {hint && maxBytes ? " · " : null}
          {maxBytes ? `${t("maxSize")} ${sizeLabel(maxBytes)}` : null}
        </span>
      ) : null}
      <input
        id={inputId}
        type="file"
        accept={accept}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        className="sr-only"
        onChange={(e: ChangeEvent<HTMLInputElement>) => {
          take(e.currentTarget.files?.[0]);
          e.currentTarget.value = "";
        }}
      />
    </label>
  );
}
