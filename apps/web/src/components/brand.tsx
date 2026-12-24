import { ProductIcon } from "@resana/ui/product-icon";
import { getTranslations } from "next-intl/server";
import { BRAND_ID } from "@/lib/constants";

/** Product icon + name for the shell; a Server Component so the SVG art stays off the client bundle. */
export async function Brand({ org }: { org?: string | null }) {
  const t = await getTranslations("meta");
  return (
    <>
      <ProductIcon product={BRAND_ID} size={36} />
      <div className="min-w-0 leading-tight">
        <p className="truncate text-base font-bold">{t("name")}</p>
        {org ? <p className="truncate text-xs text-muted">{org}</p> : null}
      </div>
    </>
  );
}
