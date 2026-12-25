import { describe, expect, it } from "vitest";
import css from "../styles.css?raw";

/**
 * WCAG 2.2 AA (4.5:1) for every text tone on the backgrounds it is drawn on, computed from the
 * tokens in styles.css: a badge's text on its tinted (-soft) fill over each surface, product
 * accents, white labels on the strong accent and muted text.
 */
const AA = 4.5;

type Rgb = [number, number, number];
type Paint = { rgb: Rgb; alpha: number };

const palette = new Map(
  [...css.matchAll(/--color-([a-z0-9-]+):\s*(#[0-9a-f]{6})\s*;/gi)].map((m) => [m[1] as string, m[2] as string]),
);

/** The `{ … }` body of the rule that contains `marker`. */
function block(marker: string): string {
  const at = css.indexOf(marker);
  if (at < 0) throw new Error(`no rule with ${marker}`);
  return css.slice(css.lastIndexOf("{", at) + 1, css.indexOf("}", at));
}

function tokens(body: string): Map<string, string> {
  return new Map(
    [...body.matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)].map((m) => [m[1] as string, (m[2] as string).trim()]),
  );
}

function paint(value: string, scope: Map<string, string>[]): Paint {
  const ref = /^var\(--([a-z0-9-]+)\)$/.exec(value);
  if (ref) {
    const name = ref[1] as string;
    const found = name.startsWith("color-") ? palette.get(name.slice(6)) : scope.find((t) => t.has(name))?.get(name);
    if (!found) throw new Error(`unresolved ${value}`);
    return paint(found, scope);
  }
  const hex = /^#([0-9a-f]{6})$/i.exec(value);
  if (hex) {
    const n = Number.parseInt(hex[1] as string, 16);
    return { rgb: [(n >> 16) & 255, (n >> 8) & 255, n & 255], alpha: 1 };
  }
  const rgb = /^rgb\((\d+) (\d+) (\d+) \/ ([\d.]+)\)$/.exec(value);
  if (rgb) return { rgb: [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])], alpha: Number(rgb[4]) };
  throw new Error(`unsupported colour ${value}`);
}

function over(top: Paint, below: Rgb): Rgb {
  return top.rgb.map((c, i) => Math.round(top.alpha * c + (1 - top.alpha) * (below[i] as number))) as Rgb;
}

function luminance([r, g, b]: Rgb): number {
  const ch = (x: number) => (x / 255 <= 0.03928 ? x / 255 / 12.92 : ((x / 255 + 0.055) / 1.055) ** 2.4);
  return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
}

function contrast(a: Rgb, b: Rgb): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

const themes = {
  light: tokens(block("color-scheme: light;")),
  dark: tokens(block("color-scheme: dark;")),
};
const SURFACES = ["surface", "bg", "surface-2"] as const;

function surfaces(theme: keyof typeof themes): Rgb[] {
  const scope = theme === "dark" ? [themes.dark, themes.light] : [themes.light];
  return SURFACES.map((s) => paint(`var(--${s})`, scope).rgb);
}

/** Lowest contrast of `fg` on `soft` laid over each surface of the theme. */
function worst(fg: string, soft: string, theme: keyof typeof themes, extra: Map<string, string>[] = []): number {
  const scope = [...extra, ...(theme === "dark" ? [themes.dark, themes.light] : [themes.light])];
  const text = paint(fg, scope).rgb;
  const fill = paint(soft, scope);
  return Math.min(...surfaces(theme).map((s) => contrast(text, over(fill, s))));
}

describe("contrast of the design tokens", () => {
  for (const theme of ["light", "dark"] as const) {
    for (const tone of ["success", "warning", "danger", "info", "ai", "product"]) {
      it(`${tone} text on its tint, every ${theme} surface`, () => {
        expect(worst(`var(--${tone}-fg)`, `var(--${tone}-soft)`, theme)).toBeGreaterThanOrEqual(AA);
      });
    }
    it(`muted text on every ${theme} surface`, () => {
      expect(worst("var(--muted)", "rgb(0 0 0 / 0)", theme)).toBeGreaterThanOrEqual(AA);
    });
  }

  const products = [
    ...css.matchAll(/((?:\[data-[^\]]+\][^{,]*,\s*)*\[data-[^\]]+\][^{,]*)\{([^}]*--product-fg[^}]*)\}/g),
  ];
  it("finds the product accent rules", () => {
    expect(products.length).toBeGreaterThanOrEqual(6);
  });
  for (const [, selector, body] of products) {
    const theme = (selector as string).includes('data-theme="dark"') ? "dark" : "light";
    const name = /data-product="([a-z]+)"/.exec(selector as string)?.[1] ?? "default";
    const own = tokens(body as string);
    it(`${name} accent (${theme}) on its tint and under white labels`, () => {
      expect(worst("var(--product-fg)", "var(--product-soft)", theme, [own])).toBeGreaterThanOrEqual(AA);
      if (own.has("product-strong")) {
        const strong = paint(own.get("product-strong") as string, [own, themes.light]).rgb;
        expect(contrast([255, 255, 255], strong)).toBeGreaterThanOrEqual(AA);
      }
    });
  }
});

describe("shared workspaces and public pages", () => {
  const light = tokens(block("--bg: #f6f6f6;"));
  const dark = tokens(block("--bg: #090909;"));

  for (const [name, scope] of [
    ["light", [light]],
    ["dark", [dark, light]],
  ] as const) {
    it(`keeps ${name} text and action labels readable against neutral surfaces`, () => {
      const read = (token: string) => paint(`var(--${token})`, [...scope]).rgb;
      for (const tone of ["bg", "surface", "surface-2"]) {
        const surface = read(tone);
        expect(new Set(surface).size).toBe(1);
        for (const text of ["fg", "muted", "product-fg"]) {
          expect(contrast(read(text), surface)).toBeGreaterThanOrEqual(AA);
        }
      }
      expect(contrast(read("product"), read("on-product"))).toBeGreaterThanOrEqual(AA);
      expect(contrast(read("art-ink"), read("art-paper"))).toBeGreaterThan(10);
    });
  }
});
