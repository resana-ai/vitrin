/** The look of a résumé. What each design starts from is known to the API only; it says so with every preview. */

export const KINDS = ["simple", "twoColumns", "creative", "formal", "study"] as const;
export type Kind = (typeof KINDS)[number];

/** Every design with the group it is listed under; `plain` ones are a single column that any hiring software can read. */
const CATALOGUE = {
  classic: { kind: "simple", plain: true },
  modern: { kind: "creative", plain: true },
  compact: { kind: "simple", plain: true },
  columns: { kind: "twoColumns", plain: false },
  timeline: { kind: "creative", plain: false },
  executive: { kind: "formal", plain: true },
  academic: { kind: "study", plain: true },
  portfolio: { kind: "creative", plain: false },
  studio: { kind: "twoColumns", plain: false },
  mirror: { kind: "twoColumns", plain: false },
  swiss: { kind: "simple", plain: true },
  elegant: { kind: "formal", plain: true },
  newspaper: { kind: "twoColumns", plain: false },
  boxed: { kind: "simple", plain: true },
  ribbon: { kind: "simple", plain: true },
  frame: { kind: "formal", plain: true },
  mosaic: { kind: "creative", plain: false },
  ledger: { kind: "formal", plain: false },
  bold: { kind: "creative", plain: true },
  minimal: { kind: "simple", plain: true },
  creative: { kind: "creative", plain: true },
  functional: { kind: "study", plain: true },
  formal: { kind: "formal", plain: true },
  graduate: { kind: "study", plain: true },
} as const satisfies Record<string, { kind: Kind; plain: boolean }>;

export type Template = keyof typeof CATALOGUE;
export const TEMPLATES = Object.keys(CATALOGUE) as Template[];

export const isPlain = (name: Template) => CATALOGUE[name].plain;

/** `kind` "all" or a group; `plain` only those that are one column. */
export function chosenTemplates(kind: Kind | "all", plain: boolean): Template[] {
  return TEMPLATES.filter((name) => (kind === "all" || CATALOGUE[name].kind === kind) && (!plain || CATALOGUE[name].plain));
}

export interface Design {
  template: Template;
  accent: string;
  font: "vazirmatn" | "sora";
  text_size: number;
  spacing: number;
  margin: number;
  paper: "A4" | "Letter";
  photo: boolean;
  photo_shape: "round" | "square";
  qr: boolean;
  icons: boolean;
  levels: "words" | "dots" | "bars";
  page_numbers: boolean;
  order: string[];
  hidden: string[];
  titles: Record<string, { fa?: string; en?: string }>;
}

export interface Pages {
  pages: { width: number; height: number; image: string }[];
  count: number;
  /** The same words for those who listen instead of look. */
  text: string;
}

/** The preview endpoints return rasterized pages plus the same text for screen readers. */
export function hasPages(value: unknown): value is Pages {
  if (!value || typeof value !== "object") return false;
  const data = value as Partial<Pages>;
  return typeof data.text === "string" &&
    Array.isArray(data.pages) && data.pages.length > 0 &&
    typeof data.count === "number" && Number.isSafeInteger(data.count) && data.count >= data.pages.length &&
    data.pages.every((page) =>
      Number.isSafeInteger(page?.width) && page.width > 0 &&
      Number.isSafeInteger(page.height) && page.height > 0 &&
      typeof page.image === "string" && /^data:image\/(?:webp|png|jpeg);base64,.+/.test(page.image));
}

export interface Preview extends Pages {
  can_fit: boolean;
  design: Design;
  sections: { name: string; title: string; hidden: boolean }[];
}

/** Colours that stay readable on white paper. */
export const ACCENTS = ["#171717", "#1f3a5f", "#0f766e", "#166534", "#7f1d1d", "#c2410c", "#6b4f2a", "#7c3aed"] as const;

/** A new design brings its own colour, font and measures; what the person decided about the contents stays. */
export function withTemplate(design: Partial<Design> | undefined, template: Template): Partial<Design> {
  const { paper, photo, photo_shape, qr, page_numbers, order, hidden, titles } = design ?? {};
  const kept = { paper, photo, photo_shape, qr, page_numbers, order, hidden, titles };
  return { ...Object.fromEntries(Object.entries(kept).filter(([, value]) => value !== undefined)), template };
}
