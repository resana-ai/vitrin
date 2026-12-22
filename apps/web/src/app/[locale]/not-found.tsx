import { House } from "lucide-react";
import { Button } from "@resana/ui/button";
import { EmptyState } from "@resana/ui/empty-state";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { BRAND_ID } from "@/lib/constants";

export default async function NotFound() {
  const t = await getTranslations("errors");
  return (
    <main id="main" className="grid min-h-dvh place-items-center px-4">
      <EmptyState
        heading="h1"
        art="search"
        product={BRAND_ID}
        title={t("notFoundTitle")}
        description={t("notFoundBody")}
        actions={
          <Button asChild variant="outline">
            <Link href="/"><House aria-hidden /> {t("home")}</Link>
          </Button>
        }
      />
    </main>
  );
}
