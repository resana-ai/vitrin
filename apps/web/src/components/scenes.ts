import type { Mark, Scene, Solid, Vec3 } from "@resana/ui/iso/engine";
import { block, bubble, keys, papers, person, scene, screen, tiles } from "@resana/ui/iso/kit";

/** A résumé standing up: the person, a heading, and lines that are pressed one by one. */
const resume = ([x, y, z]: Vec3, w: number, h: number, lines: number, on: readonly number[] = []): Solid[] => {
  const step = (h - 40) / lines;
  return [
    {
      at: [x, y, z], size: [w, 8, h], cut: "front", r: 5,
      marks: [
        { circle: [16, h - 17, 8], fill: "tint" },
        { line: [[30, h - 13], [w - 12, h - 13]], bold: true },
        { line: [[30, h - 21], [w - 26, h - 21]] },
      ],
    },
    ...Array.from({ length: lines }, (_, i): Solid => ({
      at: [x + 9, y + 8, z + h - 36 - (i + 1) * step + 4], size: [w - 18 - (i % 3) * 9, 3, step - 5], cut: "front", r: 2, tone: "tint", key: true, on: on.includes(i),
    })),
  ];
};

/** An open envelope with its letter half out. */
const envelope = ([x, y, z]: Vec3, w: number, h: number): Solid[] => [
  { at: [x, y, z], size: [w, 5, h], cut: "front", r: 4, tone: "tint" },
  { at: [x + 8, y + 5, z + 14], size: [w - 16, 4, h + 10], cut: "front", r: 3, key: true, marks: Array.from({ length: 4 }, (_, i): Mark => ({ line: [[9, h + 1 - i * 9], [w - 26 - (i % 2) * 12, h + 1 - i * 9]], bold: i === 0 })) },
  { at: [x, y + 9, z], size: [w, 4, h], cut: "front", poly: [[0, 0], [1, 0], [1, 1], [0.5, 0.42], [0, 1]], tone: "paper", marks: [{ line: [[2, 2], [w * 0.4, h * 0.5]] }, { line: [[w - 2, 2], [w * 0.6, h * 0.5]] }] },
];

/** A link of a chain, standing. */
const link = ([x, y, z]: Vec3, w: number, h: number, on = false): Solid => ({
  at: [x, y, z], size: [w, 9, h], cut: "front", r: h / 2, tone: "paper", key: true, on,
  marks: [{ rect: [9, 9, w - 18, h - 18, (h - 18) / 2], fill: "depth" }],
});

/** Vitrin's isometric scenes. Every section shows what is done there. */
export const scenes = {
  /** Confirmed facts become a résumé; the résumé is held against a job and opens as a page. */
  home: scene(
    [
      { id: "facts", pin: [40, 122, 16], solids: tiles([16, 92, 0], 3, 4, [18, 16], { gap: 5, on: [1, 5, 9], height: 8 }) },
      { id: "resume", pin: [60, 46, 128], solids: [block([22, 30, 0], [82, 28, 6], { tone: "tint", r: 6 }), ...resume([28, 38, 6], 70, 116, 6, [1, 4])] },
      { id: "job", pin: [164, 26, 94], solids: [...screen([128, 24, 0], 78, 90, 2), ...keys([138, 33, 10], 3, 2, [15, 14], { on: [0, 1, 4] })] },
      { id: "page", pin: [160, 126, 72], float: 2, solids: [...screen([118, 118, 6], 84, 66), ...keys([126, 127, 14], 1, 3, [40, 8], { gap: 3, on: [0], tick: false }), { at: [174, 127, 14], size: [20, 3, 30], cut: "front", r: 9, tone: "tint", key: true }] },
    ],
    [[[42, 92, 0], [42, 72, 0], [62, 72, 0], [62, 58, 0]], [[104, 44, 0], [128, 44, 0]], [[104, 52, 0], [112, 52, 0], [112, 94, 0], [160, 94, 0], [160, 118, 0]]],
  ),
  /** The desk: one résumé open, its sections beside it, earlier versions below. */
  resumes: scene(
    [
      { id: "write", pin: [84, 40, 138], solids: resume([46, 34, 0], 84, 134, 7, [2, 3]) },
      { id: "check", pin: [178, 40, 88], solids: [...screen([148, 34, 0], 56, 84), ...keys([157, 43, 10], 1, 3, [38, 12], { gap: 5, on: [0, 1] })] },
      { id: "versions", pin: [70, 132, 22], solids: [...papers([24, 104, 0], 50, 58, 3, 3), ...papers([88, 104, 0], 50, 58, 2, 3)] },
    ],
    [[[88, 42, 0], [88, 78, 0], [48, 78, 0], [48, 104, 0]], [[130, 42, 0], [148, 42, 0]]],
  ),
  /** A file goes through the reader and comes out as facts to confirm. */
  facts: scene(
    [
      { id: "file", pin: [38, 130, 24], solids: papers([16, 104, 0], 52, 64, 3, 4) },
      { id: "read", pin: [62, 44, 86], solids: [block([28, 26, 0], [74, 46, 14], { r: 8, tone: "tint" }), { at: [34, 34, 14], size: [62, 28, 58], cut: "front", r: 9, marks: [{ rect: [9, 16, 44, 9, 4], fill: "ink" }, { circle: [13, 42, 4], fill: "accent" }, { circle: [27, 42, 4], fill: "tint" }] }, { at: [44, 62, 30], size: [42, 22, 3], r: 2, key: true }] },
      { id: "confirm", pin: [164, 90, 14], solids: tiles([120, 44, 0], 3, 5, [24, 18], { gap: 6, on: [0, 1, 4, 6, 10], height: 9 }) },
    ],
    [[[42, 104, 0], [42, 72, 0]], [[102, 50, 0], [120, 50, 0]]],
  ),
  /** The job's requirements on one side, the résumé on the other, matches between them. */
  tailor: scene(
    [
      { id: "job", pin: [52, 40, 114], solids: [...screen([16, 32, 0], 76, 110, 0), ...keys([25, 41, 12], 2, 4, [26, 15], { gap: 5, on: [0, 1, 3, 4, 6] })] },
      { id: "variant", pin: [170, 40, 128], solids: resume([134, 32, 0], 74, 124, 6, [0, 2, 3]) },
      { id: "suggest", pin: [92, 134, 78], float: 2, solids: bubble([54, 126, 8], 84, 66, 3) },
    ],
    [[[92, 38, 0], [134, 38, 0]], [[170, 40, 0], [170, 132, 0], [138, 132, 0]]],
  ),
  /** A letter ready for its envelope; the person sends it. */
  letters: scene(
    [
      { id: "letter", pin: [66, 46, 104], solids: envelope([22, 40, 0], 92, 70) },
      { id: "tone", pin: [176, 52, 70], float: 2, solids: bubble([140, 46, 6], 66, 56, 2, "tint") },
      { id: "resume", pin: [66, 134, 16], solids: papers([34, 106, 0], 58, 64, 3) },
      { id: "reader", pin: [172, 134, 40], solids: person([160, 122, 0], 1.15, true) },
    ],
    [[[62, 106, 0], [62, 53, 0]], [[114, 80, 0], [173, 80, 0], [173, 122, 0]]],
  ),
  /** A résumé leaves as a file or behind a link that closes by itself. */
  share: scene(
    [
      { id: "files", pin: [44, 58, 66], solids: [0, 1, 2].map((i): Solid => ({ at: [18, 30 + i * 22, 0], size: [62, 6, 60 + i * -8], cut: "front", r: 5, key: true, on: i === 2, tone: "paper", marks: [{ line: [[9, 14], [44, 14]], bold: true }, { line: [[9, 24], [34, 24]] }] })) },
      { id: "link", pin: [160, 46, 68], solids: [block([98, 36, 0], [112, 26, 8], { tone: "tint", r: 8 }), link([104, 38, 8], 56, 34, true), link([146, 50, 8], 56, 34)] },
      { id: "stop", pin: [146, 128, 34], solids: [block([102, 104, 0], [92, 58, 10], { r: 10 }), { at: [110, 112, 10], size: [42, 42, 10], round: true, tone: "tint", key: true, on: true, marks: [{ line: [[21, 21], [21, 34]], bold: true }, { line: [[21, 21], [30, 21]], bold: true }] }, { at: [160, 116, 10], size: [26, 34, 8], r: 6, tone: "accent", key: true }] },
    ],
    [[[80, 50, 0], [98, 50, 0]], [[146, 62, 0], [146, 104, 0]]],
  ),
  /** The public page, the people who open it and the messages they leave. */
  page: scene(
    [
      { id: "page", pin: [84, 36, 128], solids: [...screen([28, 28, 0], 118, 124), { at: [38, 37, 70], size: [30, 3, 30], cut: "front", r: 15, tone: "tint", key: true }, ...keys([76, 37, 72], 1, 2, [58, 11], { gap: 6, on: [0], tick: false }), ...keys([38, 37, 12], 3, 2, [28, 20], { gap: 6, tick: false })] },
      { id: "messages", pin: [178, 52, 66], float: 2, solids: bubble([160, 46, 6], 50, 50, 2, "tint") },
      { id: "visitors", pin: [104, 134, 40], solids: [...person([42, 124, 0], 1), ...person([92, 134, 0], 1.05, true), ...person([144, 122, 0], 1)] },
    ],
    [[[53, 124, 0], [53, 84, 0], [84, 84, 0], [84, 36, 0]], [[155, 122, 0], [155, 84, 0], [184, 84, 0], [184, 54, 0]]],
  ),
} satisfies Record<string, Scene>;

export type SceneName = keyof typeof scenes;
