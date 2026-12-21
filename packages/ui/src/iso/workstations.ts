import type { Mark, Solid, Vec3 } from "./engine";
import { block, keys, papers, person, screen, tiles } from "./kit";

/**
 * Subject-specific solids occupy an 80 × 76 station. Local coordinates keep
 * the same artwork usable as a small title object or part of a larger map.
 */
type Model = (o: Vec3, group: string) => Solid[];
const at = ([x, y, z]: Vec3, dx: number, dy: number, dz = 0): Vec3 => [x + dx, y + dy, z + dz];
const plinth = (o: Vec3, height = 5): Solid => block(o, [80, 72, height], { r: 10, tone: "tint" });
const front = (o: Vec3, width: number, height: number, marks: Mark[] = [], opts: Partial<Solid> = {}): Solid =>
  block(o, [width, 6, height], { r: 4, cut: "front", marks, key: true, ...opts });
const dial = (o: Vec3, size: number, marks: Mark[]): Solid => front(o, size, size, marks, { round: true });
const dot = (x: number, y: number, r: number): Mark => ({ circle: [x, y, r], fill: "accent" });
const line = (x: number, y: number, length: number, bold = false): Mark => ({
  line: [
    [x, y],
    [x + length, y],
  ],
  bold,
});
const check = (x: number, y: number, w: number): Mark => ({
  line: [
    [x, y + w * 0.5],
    [x + w * 0.36, y + w * 0.12],
    [x + w, y + w * 0.92],
  ],
  bold: true,
});
const note = (x: number, y: number, w: number, count: number): Mark[] =>
  Array.from({ length: count }, (_, i) => line(x, y - i * 6, w * (i === count - 1 ? 0.6 : 1), i === 0));
const portrait = (x: number, y: number): Mark[] => [dot(x + 8, y + 11, 4), { rect: [x, y, 16, 6, 3], fill: "tint" }];
const clock = (o: Vec3, s: number) =>
  dial(o, s, [
    { circle: [s * 0.5, s * 0.5, s * 0.41] },
    {
      line: [
        [s * 0.5, s * 0.8],
        [s * 0.5, s * 0.5],
        [s * 0.72, s * 0.41],
      ],
      bold: true,
    },
    dot(s * 0.5, s * 0.5, s * 0.05),
  ]);
const deskCalendar = (o: Vec3, group: string): Solid[] => [
  front(o, 65, 62, [{ rect: [2, 46, 61, 14, 3], fill: "accent" }], { key: false }),
  ...[11, 46].map((x) => front(at(o, x, 2, 55), 7, 14, [], { tone: "tint" })),
  ...keys(at(o, 6, 6, 6), 4, 3, [10, 9], { gap: 4, group, on: [6] }),
];
const stack = (o: Vec3, n: number, len: number): Solid[] =>
  Array.from({ length: n }, (_, i) =>
    block(at(o, (i % 2) * 3, 0, i * 11), [len - (i % 2) * 6, 40, 11], {
      r: 3,
      key: true,
      tone: i % 2 ? "tint" : "paper",
      marks: [
        {
          on: "front",
          line: [
            [6, 5],
            [len - 14, 5],
          ],
          bold: true,
        },
        { on: "side", rect: [6, 3, 19, 5, 2], fill: "accent" },
      ],
    }),
  );
const slider = (o: Vec3, x: number, group: string): Solid[] => [
  block(at(o, 0, 4), [54, 5, 3], { r: 2, tone: "depth" }),
  block(at(o, x, 0, 3), [14, 14, 9], { round: true, tone: "paper", key: true, group, on: x > 28 }),
];

export const workstations = {
  calendar: (o, g) => [
    plinth(o),
    ...deskCalendar(at(o, 7, 12, 5), g),
    ...tiles(at(o, 12, 40, 5), 3, 1, [14, 18], { gap: 7, group: g + "-days", on: [1] }),
  ],
  booking: (o, g) => [
    plinth(o),
    ...deskCalendar(at(o, 3, 4, 5), g),
    block(at(o, 33, 44, 5), [42, 16, 9], { tone: "depth" }),
    clock(at(o, 32, 49, 12), 44),
    ...person(at(o, 7, 38, 5), 0.86),
  ],
  availability: (o, g) => [
    plinth(o),
    front(at(o, 9, 9, 5), 56, 50, [...note(8, 37, 38, 2), line(7, 9, 40)]),
    clock(at(o, 36, 17, 21), 43),
    ...slider(at(o, 11, 37, 5), 6, g),
    ...slider(at(o, 11, 53, 5), 33, g),
  ],
  microphone: (o) => [
    block(at(o, 11, 11), [57, 53, 8], { round: true, tone: "tint", key: true }),
    block(at(o, 35, 32, 8), [8, 8, 17], { round: true, tone: "accent" }),
    front(at(o, 15, 31, 23), 49, 7, [], { tone: "depth" }),
    ...[15, 58].map((x) => front(at(o, x, 32, 25), 6, 28, [], { tone: "tint" })),
    block(at(o, 24, 22, 32), [31, 25, 49], {
      cut: "front",
      r: 15,
      key: true,
      marks: [line(9, 37, 13, true), line(6, 31, 19), line(6, 25, 19), line(9, 19, 13), dot(15, 8, 2)],
    }),
  ],
  camera: (o) => [
    plinth(o),
    block(at(o, 33, 30, 5), [16, 14, 22], { r: 3, tone: "depth" }),
    block(at(o, 6, 19, 25), [64, 28, 38], { cut: "front", r: 7, key: true, marks: [dot(54, 28, 3), line(46, 9, 15)] }),
    block(at(o, 12, 43, 27), [34, 14, 34], {
      round: true,
      cut: "front",
      tone: "accent",
      key: true,
      marks: [{ circle: [17, 17, 11], fill: "tint" }, dot(17, 17, 6), { circle: [14, 21, 2], fill: "paper" }],
    }),
    block(at(o, 45, 26, 63), [14, 13, 5], { round: true, tone: "tint", key: true }),
  ],
  waveform: (o, g) => [
    plinth(o),
    front(at(o, 2, 10, 5), 76, 61, [line(4, 29, 68), line(5, 8, 63)]),
    ...[9, 15, 32, 24, 40, 19, 29, 11, 16].map((height, i) =>
      front(at(o, 7 + i * 7.6, 16, 35 - height / 2), 5, height, [], { r: 2, group: g, on: i === 4 }),
    ),
    ...slider(at(o, 12, 42, 5), 18, g + "-play"),
  ],
  interview: (o, g) => [
    ...screen(at(o, 0, 6), 80, 68),
    ...[0, 1].map((i) => front(at(o, 6 + 35 * i, 15, 10), 32, 34, portrait(8, 10), { group: g, on: i === 0 })),
    block(at(o, 14, 48), [51, 18, 9], { r: 8, tone: "tint" }),
    ...[0, 1, 2].map((i) => block(at(o, 20 + i * 15, 51, 9), [11, 11, 4], { key: true, round: true, on: i === 1 })),
  ],
  compare: (o, g) => [
    plinth(o),
    ...[0, 1].map((i) =>
      front(
        at(o, 3 + 36 * i, 7 + 15 * i, 5),
        38,
        60,
        [...note(6, 50, 24, 3), ...note(6, 19, 23, 2), { rect: [4, 26, 30, 8, 2], fill: i ? "accent" : "tint" }],
        { group: g, on: i === 1 },
      ),
    ),
    block(at(o, 14, 44, 5), [54, 20, 6], {
      key: true,
      marks: [
        {
          line: [
            [6, 10],
            [12, 4],
            [12, 16],
            [6, 10],
            [47, 10],
            [41, 4],
            [41, 16],
            [47, 10],
          ],
          bold: true,
        },
      ],
    }),
  ],
  contract: (o) => [
    ...papers(at(o, 0, 0), 47, 64, 2, 3),
    block(at(o, 59, 7), [16, 16, 58], {
      r: 5,
      tone: "tint",
      key: true,
      marks: [
        {
          on: "front",
          line: [
            [8, 8],
            [8, 48],
          ],
          bold: true,
        },
      ],
    }),
    block(at(o, 57, 5, 58), [20, 20, 13], { r: 6, tone: "accent", key: true }),
    block(at(o, 49, 39), [28, 28, 8], { round: true, tone: "depth" }),
    block(at(o, 51, 41, 8), [24, 24, 9], { round: true, key: true, marks: [check(6, 5, 12)] }),
  ],
  balance: (o) => [
    block(at(o, 19, 11), [42, 49, 7], { r: 7, tone: "depth" }),
    block(at(o, 35, 30, 7), [9, 10, 65], { round: true, tone: "accent" }),
    front(at(o, 5, 33, 61), 70, 6, [], { tone: "tint" }),
    dial(at(o, 33, 39, 58), 13, [dot(6, 6, 3)]),
    ...[1, 50].flatMap((x) => [
      front(
        at(o, x + 4, 34, 24),
        21,
        36,
        [
          {
            line: [
              [1, 1],
              [10, 34],
              [19, 1],
            ],
            bold: true,
          },
        ],
        { tone: "tint" },
      ),
      block(at(o, x, 21, 16), [29, 29, 9], { r: 10, key: true, marks: [{ circle: [14, 14, 8], fill: "tint" }] }),
    ]),
  ],
  calculator: (o, g) => [
    plinth(o),
    front(at(o, 6, 7, 5), 55, 70, [{ rect: [6, 50, 43, 13, 2], fill: "depth" }, line(30, 56, 14, true)]),
    ...keys(at(o, 12, 13, 12), 3, 3, [11, 11], { gap: 5, group: g, on: [5], tick: false }),
    ...[0, 1, 2].map((i) =>
      block(at(o, 49, 39, 5 + i * 6), [25, 25, 6], { round: true, tone: i === 2 ? "paper" : "tint", key: true }),
    ),
  ],
  receipt: (o) => [
    plinth(o),
    block(at(o, 10, 9, 5), [60, 41, 23], {
      tone: "tint",
      key: true,
      marks: [
        {
          on: "front",
          line: [
            [10, 11],
            [50, 11],
          ],
          bold: true,
        },
      ],
    }),
    front(at(o, 18, 15, 28), 44, 47, [...note(6, 40, 31, 4), line(6, 14, 32), line(22, 7, 15, true)]),
    block(at(o, 22, 49, 14), [35, 21, 3], { key: true, marks: [line(5, 7, 24), line(5, 13, 18)] }),
  ],
  identity: (o) => [
    plinth(o),
    front(at(o, 34, 22, 5), 12, 60, [], { tone: "depth" }),
    front(at(o, 3, 31, 14), 74, 48, [
      { rect: [4, 6, 25, 30, 3], fill: "tint" },
      ...portrait(8, 13),
      ...note(35, 31, 31, 3),
      line(35, 9, 18, true),
      { rect: [29, 40, 16, 4, 2], fill: "depth" },
    ]),
    front(at(o, 36, 32, 56), 8, 15, [], { tone: "accent" }),
  ],
  campus: (o, g) => [
    plinth(o),
    block(at(o, 8, 4, 5), [35, 34, 68], { r: 3, tone: "paper" }),
    ...keys(at(o, 13, 38, 19), 2, 4, [10, 9], { gap: 5, group: g, on: [4], tick: false }),
    block(at(o, 44, 19, 5), [28, 35, 39], {
      r: 3,
      tone: "tint",
      key: true,
      marks: [
        { on: "front", rect: [7, 0, 14, 19, 1], fill: "accent" },
        {
          on: "front",
          line: [
            [6, 30],
            [22, 30],
          ],
          bold: true,
        },
      ],
    }),
    ...tiles(at(o, 42, 55, 5), 2, 1, [14, 10], { gap: 3, height: 3 }),
  ],
  workflow: (o, g) => [
    plinth(o),
    front(at(o, 3, 4, 5), 74, 61, [
      {
        line: [
          [17, 31],
          [36, 31],
          [36, 46],
          [58, 46],
        ],
      },
      {
        line: [
          [36, 31],
          [36, 15],
          [58, 15],
        ],
      },
    ]),
    ...[
      [10, 27],
      [51, 43],
      [51, 11],
    ].map(([x, y], i) =>
      front(at(o, x!, 10, y!), 18, 18, [i === 1 ? check(4, 4, 10) : dot(9, 9, 3)], { group: g, on: i === 1 }),
    ),
    ...tiles(at(o, 12, 39, 5), 3, 1, [15, 17], { group: g + "-task", on: [1] }),
  ],
  controls: (o, g) => [
    plinth(o),
    ...[9, 32, 53].flatMap((y, i) => slider(at(o, 12, y, 5), [4, 36, 16][i]!, g)),
    front(at(o, 9, 3, 5), 61, 28, [...note(6, 19, 35, 2), dot(49, 15, 5)]),
  ],
  archive: (o, g) => [
    plinth(o),
    ...[0, 1, 2].map((i) =>
      block(at(o, 11, 7, 5 + i * 21), [57, i === 1 ? 56 : 40, 20], {
        key: true,
        tone: i === 1 ? "paper" : "tint",
        r: 4,
        group: g,
        on: i === 1,
        marks: [
          { on: "front", rect: [16, 7, 25, 7, 2], fill: "paper" },
          {
            on: "front",
            line: [
              [21, 10],
              [37, 10],
            ],
            bold: true,
          },
        ],
      }),
    ),
  ],
  certificate: (o) => [
    plinth(o),
    front(at(o, 3, 12, 5), 68, 54, [{ rect: [4, 4, 60, 46, 4] }, ...note(10, 41, 47, 3), line(9, 11, 20)]),
    ...[45, 59].map((x) =>
      block(at(o, x, 29, 5), [11, 5, 22], {
        cut: "front",
        tone: "tint",
        poly: [
          [0, 0],
          [0.5, 0.28],
          [1, 0],
          [1, 1],
          [0, 1],
        ],
        key: true,
      }),
    ),
    dial(at(o, 40, 32, 18), 34, [{ circle: [17, 17, 13], fill: "tint" }, check(9, 10, 15)]),
  ],
  approval: (o) => [
    plinth(o),
    ...papers(at(o, 8, 8, 5), 49, 58, 2, 3),
    block(at(o, 42, 29, 16), [33, 30, 9], {
      r: 5,
      tone: "accent",
      key: true,
      marks: [
        {
          on: "front",
          line: [
            [5, 4],
            [28, 4],
          ],
        },
      ],
    }),
    block(at(o, 46, 32, 25), [25, 24, 7], { r: 6, tone: "tint" }),
    block(at(o, 51, 37, 32), [15, 15, 17], { round: true }),
    { at: at(o, 46, 32, 44), size: [25, 25, 25], tone: "tint", ball: true, key: true },
  ],
  scanner: (o) => [
    plinth(o),
    block(at(o, 8, 12, 5), [63, 53, 13], {
      r: 5,
      key: true,
      marks: [
        { on: "front", circle: [53, 7, 3], fill: "accent" },
        {
          on: "front",
          line: [
            [7, 6],
            [42, 6],
          ],
          bold: true,
        },
      ],
    }),
    front(at(o, 8, 6, 16), 63, 55, [{ rect: [5, 5, 53, 45, 4], fill: "tint" }], { tone: "paper" }),
    block(at(o, 16, 19, 18), [45, 39, 3], {
      key: true,
      marks: [...portrait(5, 15), ...note(25, 28, 14, 3), line(5, 8, 34)],
    }),
    block(at(o, 9, 38, 22), [59, 3, 3], { tone: "accent", key: true }),
  ],
  reward: (o) => [
    block(at(o, 10, 12), [58, 51, 38], {
      tone: "paper",
      key: true,
      marks: [
        { on: "front", rect: [23, 0, 12, 38], fill: "depth" },
        { on: "side", rect: [20, 0, 11, 38], fill: "depth" },
      ],
    }),
    block(at(o, 7, 9, 38), [64, 57, 10], {
      tone: "tint",
      key: true,
      marks: [
        { rect: [26, 0, 12, 57], fill: "accent" },
        { rect: [0, 22, 64, 12], fill: "accent" },
      ],
    }),
    ...[16, 38].map((x) => front(at(o, x, 31, 48), 24, 17, [{ rect: [5, 5, 14, 7, 3], fill: "tint" }], { r: 8 })),
    block(at(o, 33, 29, 48), [12, 13, 11], { r: 4, tone: "depth", key: true }),
  ],
  journal: (o) => [
    plinth(o),
    ...[2, 41].flatMap((x, i) => [
      block(at(o, x, 8, 5), [37, 56, 10], { r: 4, tone: "depth" }),
      block(at(o, x + 1, 9, 15), [35, 54, 4], {
        r: 3,
        key: true,
        marks:
          i === 0
            ? [line(5, 10, 24, true), line(5, 17, 16), ...note(5, 43, 25, 3)]
            : [{ rect: [5, 7, 25, 16, 2], fill: "tint" }, ...note(5, 43, 24, 3)],
      }),
    ]),
    block(at(o, 50, 8, 20), [8, 33, 3], {
      tone: "accent",
      key: true,
      poly: [
        [0, 0],
        [1, 0],
        [1, 1],
        [0.5, 0.78],
        [0, 1],
      ],
    }),
  ],
  terminal: (o, g) => [
    plinth(o),
    ...screen(at(o, 3, 7, 5), 74, 59),
    front(
      at(o, 9, 16, 11),
      62,
      32,
      [
        {
          line: [
            [7, 23],
            [16, 16],
            [7, 9],
          ],
          bold: true,
        },
        line(20, 9, 12, true),
        line(25, 22, 26),
        line(25, 16, 17),
      ],
      { tone: "tint" },
    ),
    ...tiles(at(o, 9, 39, 5), 5, 2, [10, 9], { gap: 3, group: g, on: [3], height: 4 }),
  ],
  radar: (o) => [
    plinth(o),
    block(at(o, 29, 19, 5), [22, 24, 10], { tone: "depth" }),
    dial(at(o, 8, 28, 10), 65, [
      { circle: [32, 32, 25] },
      { circle: [32, 32, 14] },
      {
        line: [
          [32, 7],
          [32, 57],
        ],
        dash: true,
      },
      {
        line: [
          [7, 32],
          [57, 32],
        ],
        dash: true,
      },
      {
        line: [
          [32, 32],
          [48, 50],
        ],
        bold: true,
      },
      dot(43, 46, 4),
      dot(24, 22, 3),
      dot(17, 42, 2),
    ]),
    ...tiles(at(o, 13, 45, 5), 3, 1, [14, 14], { gap: 5, height: 4, on: [2] }),
  ],
  goal: (o) => [
    plinth(o),
    ...[16, 54].map((x) => front(at(o, x, 20, 5), 7, 28, [], { tone: "depth" })),
    dial(at(o, 6, 23, 15), 65, [
      { circle: [32, 32, 26], fill: "tint" },
      { circle: [32, 32, 18], fill: "paper" },
      dot(32, 32, 10),
    ]),
    block(at(o, 36, 29, 44), [5, 30, 6], { r: 2, tone: "depth", key: true }),
    block(at(o, 33, 48, 39), [12, 14, 16], { r: 3, tone: "tint", key: true }),
  ],
  learning: (o) => [
    ...stack(at(o, 4, 18), 3, 61),
    block(at(o, 25, 19, 34), [37, 35, 14], { round: true, tone: "depth" }),
    block(at(o, 6, 4, 48), [73, 64, 6], {
      poly: [
        [0, 0.5],
        [0.5, 0],
        [1, 0.5],
        [0.5, 1],
      ],
      key: true,
      marks: [dot(36, 32, 3), line(36, 32, 36)],
    }),
    block(at(o, 75, 34, 20), [3, 3, 32], { round: true, tone: "accent" }),
    block(at(o, 72, 31, 14), [9, 9, 13], { r: 3, tone: "tint", key: true }),
  ],
  cardfile: (o, g) => [
    plinth(o),
    ...[0, 1, 2].map((i) =>
      front(
        at(o, 5 + i * 6, 8 + i * 15, 5),
        54,
        66 - i * 10,
        [...portrait(5, 24), ...note(26, 36, 23, 3), line(6, 14, 36)],
        {
          tone: i === 1 ? "tint" : "paper",
          group: g,
          on: i === 0,
        },
      ),
    ),
    front(at(o, 3, 56, 5), 74, 21, [{ rect: [21, 6, 32, 9, 2], fill: "paper" }], { tone: "tint" }),
  ],
  inbox: (o) => [
    plinth(o),
    ...[0, 1].map((i) =>
      front(
        at(o, 8 + i * 8, 10 + i * 16, 5),
        54,
        55 - i * 13,
        [
          {
            line: [
              [3, 49 - i * 13],
              [27, 31 - i * 13],
              [51, 49 - i * 13],
            ],
            bold: true,
          },
        ],
        { tone: i ? "tint" : "paper" },
      ),
    ),
    ...[4, 71].map((x) => block(at(o, x, 22, 5), [6, 40, 19], { tone: "depth" })),
    front(at(o, 3, 60, 5), 74, 22, [line(25, 9, 24, true)], {
      tone: "tint",
      poly: [
        [0, 0],
        [1, 0],
        [1, 1],
        [0.68, 1],
        [0.6, 0.68],
        [0.4, 0.68],
        [0.32, 1],
        [0, 1],
      ],
    }),
  ],
  relay: (o, g) => [
    plinth(o),
    ...[0, 1, 2].map((i) =>
      block(at(o, 5, 5, 5 + i * 19), [48, 35, 16], {
        key: true,
        group: g,
        on: i === 1,
        r: 4,
        marks: [
          { on: "front", circle: [7, 8, 2.5], fill: "accent" },
          {
            on: "front",
            line: [
              [16, 8],
              [38, 8],
            ],
            bold: true,
          },
        ],
      }),
    ),
    block(at(o, 56, 23, 5), [16, 29, 17], { tone: "tint", key: true }),
    block(at(o, 26, 43, 6), [33, 8, 5], { tone: "depth" }),
    block(at(o, 20, 44, 5), [14, 16, 12], { key: true }),
    ...[22, 29].map((x) => block(at(o, x, 58, 9), [3, 10, 4], { tone: "accent" })),
  ],
  report: (o, g) => [
    plinth(o),
    front(at(o, 5, 6, 5), 69, 63, [
      ...[14, 28, 42].map((v): Mark => ({
        line: [
          [6, v],
          [63, v],
        ],
        dash: true,
      })),
      {
        line: [
          [8, 12],
          [24, 35],
          [38, 25],
          [56, 50],
        ],
        bold: true,
      },
      dot(24, 35, 3),
      dot(38, 25, 3),
      dot(56, 50, 3),
    ]),
    ...[14, 25, 19, 38].map((h, i) =>
      block(at(o, 6 + 18 * i, 39, 5), [13, 17, h], { key: true, group: g, on: i === 3 }),
    ),
  ],
} satisfies Record<string, Model>;
/** Specific activities take precedence over a generic “report”, “job” or “meeting”. */
const subjects: ReadonlyArray<readonly [keyof typeof workstations, string]> = [
  ["calculator", "calculator|calculate|estimator|محاسبه|ماشین حساب|ماشین‌حساب"],
  [
    "availability",
    "availability|available hours|working hours|free time|time slots|ساعت کاری|ساعت‌های کاری|زمان آزاد|زمان‌های آزاد|بازه‌های آزاد",
  ],
  ["interview", "live interview|interview room|مصاحبه زنده|مصاحبهٔ زنده|اتاق مصاحبه"],
  ["compare", "compare|comparison|diff|revisions|مقایسه|تفاوت|تغییرات متن"],
  ["microphone", "microphone|practice|rehears|voice|podcast|میکروفون|تمرین|صوتی"],
  ["waveform", "recording|transcript|audio|playback|رونوشت|صدا|ضبط|پیاده‌سازی صوت"],
  ["camera", "video|camera|webcam|ویدیو|ویدئو|دوربین|تماس تصویری"],
  ["booking", "booking|reschedule|appointment|reservation|زمان‌بندی|رزرو|نوبت"],
  ["calendar", "calendar|days off|holiday|تقویم|تعطیلات"],
  ["receipt", "payroll|invoice|receipt|payout|فیش حقوقی|صورتحساب|صورت‌حساب|رسید|تسویه"],
  ["balance", "lawyer|legal advice|consultation|dispute|مشاوره حقوقی|وکیل|اختلاف"],
  ["contract", "contract|agreement|clause|signature|employment offer|قرارداد|مفاد|امضا|بند قرارداد|پیشنهاد همکاری"],
  ["scanner", "scan|ocr|parse a|file upload|اسکن|تشخیص متن|بارگذاری فایل"],
  ["certificate", "credential|certificate|badge|گواهی|نشان مهارت|اعتبارنامه"],
  [
    "cardfile",
    "application file|applicant|candidate|candidates|résumé|resume|پرونده متقاضی|پروندهٔ متقاضی|متقاضی|داوطلب|رزومه",
  ],
  ["identity", "profile|identity|account details|پروفایل|نمایه|هویت|مشخصات حساب"],
  ["campus", "company|companies|branch|office|employer|شرکت|شعبه|شعب|کارفرما"],
  ["approval", "approval|approve|decision|تأیید|تایید|تصمیم"],
  ["reward", "reward|incentive|bonus|gift|پاداش|هدیه"],
  ["relay", "webhook|connection|integration|connector|وب‌هوک|وب هوک|اتصال|یکپارچه"],
  ["terminal", "api reference|developer|endpoint|sandbox|terminal|مرجع api|مستندات api|توسعه‌دهند|محیط اجرا|ترمینال"],
  ["journal", "handbook|guide|manual|documentation|راهنما|کتابچه|مستندات"],
  ["workflow", "automation|workflow|pipeline|tool calls|گردش کار|گردش‌کار|فرایند|فرآیند|خودکارسازی|فراخوانی ابزار"],
  ["controls", "setting|preferences|threshold|criteria|filter|تنظیم|ترجیحات|آستانه|معیار|فیلتر"],
  ["archive", "history|archive|audit log|تاریخچه|سابقه|بایگانی|سوابق"],
  ["radar", "sources|sourcing|discovery|discover|منابع جذب|جذب نیرو|کشف"],
  ["goal", "goal|target|milestone|هدف|نقطه عطف"],
  ["learning", "lesson|learning|training|course|آموزش|درس|دوره|یادگیری"],
  ["inbox", "inbox|received|outbox|صندوق|پیام‌های دریافتی"],
  ["report", "report|analytics|trends|dashboard|گزارش|تحلیل|آمار|داشبورد"],
];
const illustrated = subjects.map(([device, words]) => ({
  device,
  test: new RegExp(`(?<![\\p{L}\\u200c])(?:${words})`, "u"),
}));

export const workstationFor = (label: string) => illustrated.find(({ test }) => test.test(label))?.device;
