"use client";

import { House, RotateCcw } from "lucide-react";
import { Button } from "@resana/ui/button";
import { EmptyState } from "@resana/ui/empty-state";
import { useTranslations } from "next-intl";
import { useTransition } from "react";
import { Link } from "@/i18n/navigation";
import { BRAND_ID } from "@/lib/constants";

/** Next refreshes the current URL and resets the boundary in one transition. */
export default function ErrorPage({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  const t = useTranslations("errors");
  const common = useTranslations("common");
  const [pending, startTransition] = useTransition();
  return (
    <main id="main" className="grid min-h-[70dvh] place-items-center px-4">
      <div role="alert">
        <EmptyState
          heading="h1"
          device="tools"
          product={BRAND_ID}
          title={t("genericTitle")}
          description={
            <>
              {t("genericBody")}
              {error.digest ? <bdi className="num-latin mt-1 block text-xs">{error.digest}</bdi> : null}
            </>
          }
          actions={
            <>
              <Button
                aria-label={pending ? common("loading") : t("retry")}
                loading={pending}
                onClick={() => startTransition(retry)}
              >
                <RotateCcw aria-hidden /> {t("retry")}
              </Button>
              <Button asChild variant="outline">
                <Link href="/">
                  <House aria-hidden /> {t("home")}
                </Link>
              </Button>
            </>
          }
        />
      </div>
    </main>
  );
}
