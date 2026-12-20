import { type CSSProperties, useId } from "react";
import type { SvgArt } from "./brand/types";
import { cn } from "./lib/cn";

interface SvgProps {
  art: SvgArt;
  width: number;
  height: number;
  label?: string;
  className?: string;
  style?: CSSProperties;
}

/**
 * Inline brand SVG. Gradient/filter ids are prefixed per instance: browsers resolve `url(#id)` to the
 * first element with that id, and if that copy sits in a hidden subtree (e.g. the mobile drawer)
 * every other copy loses its gradient.
 */
export function BrandSvg({ art: svg, width, height, label, className, style }: SvgProps) {
  const prefix = `r${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const body = svg.body
    .replaceAll('id="', `id="${prefix}`)
    .replaceAll("url(#", `url(#${prefix}`)
    .replaceAll('href="#', `href="#${prefix}`);
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={svg.viewBox}
      width={width}
      height={height}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
      className={cn("shrink-0", className)}
      style={style}
      dangerouslySetInnerHTML={{ __html: body }}
    />
  );
}
