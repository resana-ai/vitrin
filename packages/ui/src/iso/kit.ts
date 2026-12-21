import type { Mark, Part, Scene, Solid, Tone, Vec3 } from "./engine";

/** Ready pieces for scenes. Every builder takes the corner nearest the origin and returns solids. */

export const floor = (w = 220, d = 190): Part => ({
  id: "floor",
  solids: [{
    at: [0, 0, -12], size: [w, d, 12], r: 16, tone: "paper",
    marks: [{ rect: [12, 12, w - 24, d - 24, 10], dash: true }],
  }],
});

const rows = (u: number, v: number, w: number, n: number, gap: number, on: Mark["on"]): Mark[] =>
  Array.from({ length: n }, (_, i) => ({ on, line: [[u, v - i * gap], [u + w * (i === n - 1 ? 0.55 : i % 2 ? 0.85 : 1), v - i * gap]], bold: true }));

/** A standing screen that faces the lower left, with a title bar. */
export const screen = ([x, y, z]: Vec3, w: number, h: number, lines = 0): Solid[] => [{
  at: [x, y, z], size: [w, 9, h], cut: "front", r: 7,
  marks: [
    { rect: [0.5, h - 17, w - 1, 16.5, 6], fill: "accent" },
    { circle: [10, h - 8.5, 2], fill: "paper" }, { circle: [18, h - 8.5, 2], fill: "paper" },
    ...rows(12, h - 30, w - 24, lines, 11, "front"),
  ],
}];

/** Keys in a standing panel whose front is at y: a calendar, a board, a list of choices. */
export const keys = ([x, y, z]: Vec3, cols: number, rowCount: number, [w, h]: readonly [number, number], options: { gap?: number; on?: readonly number[]; group?: string; tick?: boolean } = {}): Solid[] => {
  const { gap = 5, on = [], group, tick = true } = options;
  return Array.from({ length: cols * rowCount }, (_, i) => ({
    at: [x + (i % cols) * (w + gap), y, z + (rowCount - 1 - Math.floor(i / cols)) * (h + gap)], size: [w, 3, h], cut: "front", r: 3, tone: "tint", key: true,
    ...(group ? { group } : {}), on: on.includes(i),
    marks: tick ? [{ line: [[w * 0.3, h * 0.5], [w * 0.45, h * 0.3], [w * 0.72, h * 0.72]], when: "on", bold: true }] : [],
  }));
};

/** Tiles lying on the floor. */
export const tiles = ([x, y, z]: Vec3, cols: number, rowCount: number, [w, d]: readonly [number, number], options: { gap?: number; on?: readonly number[]; group?: string; height?: number } = {}): Solid[] => {
  const { gap = 6, on = [], group, height = 6 } = options;
  return Array.from({ length: cols * rowCount }, (_, i) => ({
    at: [x + (i % cols) * (w + gap), y + Math.floor(i / cols) * (d + gap), z], size: [w, d, height], r: 4, tone: "tint", key: true,
    ...(group ? { group } : {}), on: on.includes(i),
  }));
};

/** A sheet of paper with lines, lying or as the top of a pile. */
export const papers = ([x, y, z]: Vec3, w: number, d: number, count = 1, lines = 4): Solid[] =>
  Array.from({ length: count }, (_, i) => ({
    at: [x + (i % 2) * 3, y + (i % 3) * 2, z + i * 5], size: [w, d, 4], r: 4, key: true,
    marks: i === count - 1 ? [
      { circle: [13, 14, 6], fill: "tint" as Tone },
      { line: [[25, 11], [w - 10, 11]], bold: true }, { line: [[25, 18], [w - 22, 18]] },
      ...Array.from({ length: lines }, (_, n): Mark => ({ line: [[8, 31 + n * 8], [w - (n % 2 ? 20 : 9), 31 + n * 8]] })),
    ] : [],
  }));

/** A person, as a pawn. */
export const person = ([x, y, z]: Vec3, size = 1, on = false): Solid[] => [
  { at: [x, y, z], size: [22 * size, 22 * size, 4], round: true, tone: "accent" },
  { at: [x + 3.5 * size, y + 3.5 * size, z + 4], size: [15 * size, 15 * size, 19 * size], round: true, tone: "paper", key: true, on },
  { at: [x + 2 * size, y + 2 * size, z + 4 + 19 * size], size: [18 * size, 18 * size, 18 * size], ball: true, tone: "tint" },
];

/** A speech bubble standing up, with written lines. */
export const bubble = ([x, y, z]: Vec3, w: number, h: number, lines = 3, tone: Tone = "paper"): Solid[] => [{
  at: [x, y, z], size: [w, 8, h], cut: "front", tone,
  poly: [[0.04, 0.24], [0.16, 0.24], [0.18, 0], [0.36, 0.24], [0.96, 0.24], [1, 0.3], [1, 0.94], [0.96, 1], [0.04, 1], [0, 0.94], [0, 0.3]],
  marks: rows(w * 0.13, h * 0.8, w * 0.72, lines, h * 0.17, "front"),
}];

/** Standing bars, each its own key. */
export const bars = ([x, y, z]: Vec3, heights: readonly number[], w = 13, gap = 6, on: readonly number[] = []): Solid[] =>
  heights.map((h, i) => ({ at: [x + i * (w + gap), y, z], size: [w, w, h], r: 2, tone: "tint", key: true, on: on.includes(i) }));

export const coins = ([x, y, z]: Vec3, count: number, size = 26): Solid[] =>
  Array.from({ length: count }, (_, i) => ({
    at: [x, y, z + i * 6], size: [size, size, 5], round: true, key: true,
    marks: i === count - 1 ? [{ circle: [size / 2, size / 2, size / 3.4], fill: "tint" as Tone }] : [],
  }));

export const phone = ([x, y, z]: Vec3, w = 40, h = 78): Solid[] => [{
  at: [x, y, z], size: [w, 7, h], cut: "front", r: 7, tone: "accent",
  marks: [{ rect: [4, 8, w - 8, h - 16, 3], fill: "paper" }],
}];

export const shield = ([x, y, z]: Vec3, w = 56, h = 68, on = true): Solid[] => [{
  at: [x, y, z], size: [w, 9, h], cut: "front", tone: "paper", key: true, on,
  poly: [[0.5, 0], [0.82, 0.2], [0.97, 0.45], [1, 0.86], [0.72, 0.9], [0.5, 1], [0.28, 0.9], [0, 0.86], [0.03, 0.45], [0.18, 0.2]],
  marks: [{ line: [[w * 0.28, h * 0.52], [w * 0.45, h * 0.35], [w * 0.74, h * 0.68]], bold: true }],
}];

export const block = (at: Vec3, size: Vec3, options: Omit<Solid, "at" | "size"> = {}): Solid => ({ at, size, r: 4, ...options });

export const scene = (parts: readonly Part[], flows?: Scene["flows"]): Scene => ({ parts: [floor(), ...parts], ...(flows ? { flows } : {}) });
