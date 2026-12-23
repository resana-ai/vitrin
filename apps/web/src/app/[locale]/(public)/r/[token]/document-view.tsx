"use client";

import { Segmented } from "@resana/ui/segmented";
import { BookOpen, Files } from "lucide-react";
import { useTranslations } from "next-intl";
import { type ReactNode, useState, useSyncExternalStore } from "react";

const narrow = "(max-width: 639px)";
function subscribe(onChange: () => void) {
  const query = window.matchMedia(narrow);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/** Both views are server-rendered from the same authorized projection. The switch
 * neither requests another view of the shared link nor stores a copy locally. */
export function DocumentView({ paper, reader }: { paper: ReactNode; reader: ReactNode }) {
  const t = useTranslations("shared");
  const small = useSyncExternalStore(subscribe, () => window.matchMedia(narrow).matches, () => true);
  const [preference, setPreference] = useState<string>();
  const mode = preference ?? (small ? "reader" : "paper");
  return (
    <div className="grid min-w-0 gap-4" data-document-view={mode}>
      <Segmented
        value={mode}
        onValueChange={setPreference}
        label={t("layout")}
        className="max-w-full flex-wrap justify-self-start [&_button]:min-h-11"
        options={[
          { value: "reader", label: t("reader"), icon: <BookOpen aria-hidden /> },
          { value: "paper", label: t("paper"), icon: <Files aria-hidden /> },
        ]}
      />
      {mode === "reader" ? reader : paper}
    </div>
  );
}
