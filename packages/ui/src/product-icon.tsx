import { BrandSvg } from "./brand-svg";
import { art } from "./brand/generated";
import type { BrandId } from "./brand/products";
import type { SvgArt } from "./brand/types";
import { cn } from "./lib/cn";

export { ProductMark, type ProductMarkProps } from "./product-mark";

/*
 * Icons and logos are meant for Server Components: their SVG art (every product, ~11 KB per icon)
 * stays on the server and reaches the browser as markup only. Client components should receive
 * them as props (ReactNode) or use the small ProductMark.
 */

function pick(id: BrandId, variant: "icon" | "mark" | "logo" | "logoOnDark" | "logoFa" | "logoFaOnDark"): SvgArt {
  const found = art[id]?.[variant];
  if (!found) throw new Error(`No ${variant} art for ${id}`);
  return found;
}

export interface ProductIconProps {
  product: BrandId;
  /** Square size in px (handbook sizes: 16 favicon only, 24, 32, 40, 72, 96). */
  size?: number;
  /** Accessible name; omit when the product name is printed next to the icon. */
  label?: string;
  className?: string;
}

/** App icon: dark squircle with the glowing modular mark. */
export function ProductIcon({ product, size = 40, label, className }: ProductIconProps) {
  return <BrandSvg art={pick(product, "icon")} width={size} height={size} label={label} className={className} />;
}

export interface ProductLogoProps {
  product: BrandId;
  /** Persian wordmark (mark on the right) or Latin wordmark. */
  lang?: "fa" | "en";
  /** Height in px; logos keep their shared vertical frame so names line up (brand README). */
  height?: number;
  /** Which surface the logo sits on; `auto` swaps with the theme via CSS. */
  surface?: "light" | "dark" | "auto";
  label?: string;
  className?: string;
}

/** Horizontal wordmark. `surface="auto"` renders both and lets the theme pick (no client JS). */
export function ProductLogo({
  product,
  lang = "fa",
  height = 32,
  surface = "auto",
  label,
  className,
}: ProductLogoProps) {
  const light = pick(product, lang === "fa" ? "logoFa" : "logo");
  const dark = pick(product, lang === "fa" ? "logoFaOnDark" : "logoOnDark");
  const width = (svg: SvgArt) => Math.round((svg.width / svg.height) * height);
  if (surface === "light")
    return <BrandSvg art={light} width={width(light)} height={height} label={label} className={className} />;
  if (surface === "dark")
    return <BrandSvg art={dark} width={width(dark)} height={height} label={label} className={className} />;
  return (
    <span className={cn("inline-flex", className)} role={label ? "img" : undefined} aria-label={label}>
      <BrandSvg art={light} width={width(light)} height={height} className="dark:hidden" />
      <BrandSvg art={dark} width={width(dark)} height={height} className="hidden dark:block" />
    </span>
  );
}

/** Full-page loading mark: modules light up in sequence; static with prefers-reduced-motion. */
export function AnimatedMark({ size = 64, label }: { size?: number; label?: string }) {
  const svg = art.resana?.markAnimated;
  if (!svg) throw new Error("missing resana animated mark");
  const scale = size / Math.max(svg.width, svg.height);
  return (
    <BrandSvg art={svg} width={Math.round(svg.width * scale)} height={Math.round(svg.height * scale)} label={label} />
  );
}
