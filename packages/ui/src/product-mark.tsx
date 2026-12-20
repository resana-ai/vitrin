import { BrandSvg } from "./brand-svg";
import { marks } from "./brand/generated/marks";
import type { BrandId } from "./brand/products";

export interface ProductMarkProps {
  product: BrandId;
  /** Size of the longest side in px. */
  size?: number;
  /** Accessible name; omit when the product name is printed next to the mark. */
  label?: string;
  className?: string;
}

/** The bare modular mark (no background). Uses the small marks bundle, safe in client components. */
export function ProductMark({ product, size = 32, label, className }: ProductMarkProps) {
  const svg = marks[product];
  if (!svg) throw new Error(`No mark for ${product}`);
  const scale = size / Math.max(svg.width, svg.height);
  return (
    <BrandSvg
      art={svg}
      width={Math.round(svg.width * scale)}
      height={Math.round(svg.height * scale)}
      label={label}
      className={className}
    />
  );
}
