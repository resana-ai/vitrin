/** One SVG from brand/, without its root element: rendered by the brand components. */
export interface SvgArt {
  viewBox: string;
  width: number;
  height: number;
  body: string;
}

export type ArtVariant =
  "mark" | "markAnimated" | "icon" | "iconLight" | "logo" | "logoOnDark" | "logoFa" | "logoFaOnDark";

export type BrandArt = Partial<Record<ArtVariant, SvgArt>>;
