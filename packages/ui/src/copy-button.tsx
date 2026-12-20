"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";
import { Button, type ButtonProps } from "./button";
import { useUI } from "./provider";

/** Copies text (share links, codes) and confirms in place; announced via aria-live. */
export function CopyButton({
  text,
  label,
  variant = "outline",
  size = "md",
  ...props
}: Omit<ButtonProps, "onClick" | "children"> & { text: string; label?: string }) {
  const { t } = useUI();
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(timer);
  }, [copied]);
  return (
    <Button
      variant={variant}
      size={size}
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setCopied(true);
      }}
      {...props}
    >
      {copied ? <Check className="text-success-fg" /> : <Copy />}
      <span aria-live="polite">{copied ? t("copied") : (label ?? t("copy"))}</span>
    </Button>
  );
}
