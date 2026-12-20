"use client";

import { LayoutGrid } from "lucide-react";
import { PRODUCTS, type ProductId, SIDE_LABEL, SIDES } from "./brand/products";
import { Button } from "./button";
import { cn } from "./lib/cn";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";
import { ProductMark } from "./product-mark";
import { useUI } from "./provider";

/**
 * The Resana product launcher ("app grid"). Every product opens with the same Resana sign-in, so
 * switching never asks the user to log in again (core/frontend.md §3).
 */
export function ProductSwitcher({
  current,
  coreUrl = "https://business.resana.ai",
}: {
  current: ProductId;
  coreUrl?: string;
}) {
  const { locale, t } = useUI();
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={t("products")}>
          <LayoutGrid />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(26rem,calc(100vw-2rem))] p-3">
        <div className="flex max-h-[70dvh] flex-col gap-4 overflow-y-auto scrollbar-thin">
          <a
            href={coreUrl}
            className="flex items-center gap-3 rounded-control border border-line px-3 py-2.5 transition-colors hover:bg-surface-2"
          >
            <ProductMark product="resana" size={24} />
            <span className="text-sm font-bold">{locale === "fa" ? "رسانا" : "Resana"}</span>
          </a>
          {SIDES.map((side) => (
            <section key={side} className="flex flex-col gap-2">
              <h3 className="px-1 text-xs font-medium text-muted">{SIDE_LABEL[side][locale]}</h3>
              <ul className="grid grid-cols-3 gap-1">
                {PRODUCTS.filter((p) => p.side === side).map((product) => (
                  <li key={product.id}>
                    <a
                      href={product.url}
                      aria-current={product.id === current ? "page" : undefined}
                      title={product.tagline[locale]}
                      className={cn(
                        "flex flex-col items-center gap-1.5 rounded-control px-2 py-3 text-center transition-colors hover:bg-surface-2",
                        product.id === current && "bg-product-soft",
                      )}
                    >
                      <span className="grid size-10 place-items-center rounded-[10px] bg-ink-950 ring-1 ring-white/10">
                        <ProductMark product={product.id} size={22} />
                      </span>
                      <span className="text-xs font-medium">{product.name[locale]}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
