import { workstations } from "./workstations";
import type { Mark, Part, Scene, Solid, Vec3 } from "./engine";
import { bars, block, bubble, coins, floor, keys, papers, person, phone, screen, shield, tiles } from "./kit";

/** Ready devices, one per kind of work, and scenes made of them. Every product and Core draw from this one set. */

type Make = (at: Vec3, group: string) => Solid[];
const at = ([x, y, z]: Vec3, dx: number, dy: number, dz = 0): Vec3 => [x + dx, y + dy, z + dz];
const tick = (w: number, h: number): Mark => ({ line: [[w * 0.26, h * 0.5], [w * 0.44, h * 0.3], [w * 0.76, h * 0.72]], bold: true });
const pad = (o: Vec3, w = 78, d = 72): Solid => block(o, [w, d, 5], { r: 10, tone: "tint" });
const ring = (o: Vec3, size: number, hole: number, options: Partial<Solid> = {}): Solid =>
  block(o, [size, 7, size], { round: true, cut: "front", marks: [{ circle: [size / 2, size / 2, hole], fill: "paper" }], ...options });

/** Every device fits a square of about 80 units. */
export const devices = {
  ...workstations,
  board: (o, group) => [...screen(at(o, 0, 14), 82, 84), ...keys(at(o, 7, 23, 9), 3, 3, [20, 14], { group, on: [4] })],
  search: (o) => [pad(o), ...papers(at(o, 8, 8, 5), 46, 52, 3), block(at(o, 57, 50, 5), [7, 7, 22], { round: true, tone: "accent" }), ring(at(o, 41, 50, 24), 40, 13, { tone: "accent", key: true })],
  review: (o, group) => [...papers(at(o, 0, 26), 44, 48, 2), ...screen(at(o, 26, 6), 54, 78), ...keys(at(o, 33, 15, 10), 1, 3, [40, 13], { group, on: [0, 1] })],
  agent: (o) => [
    pad(o), block(at(o, 24, 26, 5), [30, 20, 16], { tone: "paper", key: true }),
    block(at(o, 13, 20, 23), [52, 30, 38], { r: 10, cut: "front", tone: "paper", key: true, marks: [{ rect: [7, 9, 38, 21, 7], fill: "accent" }, { circle: [18, 20, 3.4], fill: "paper" }, { circle: [34, 20, 3.4], fill: "paper" }] }),
    block(at(o, 37, 33, 61), [4, 4, 9], { round: true, tone: "accent" }), { at: at(o, 33, 29, 69), size: [12, 12, 12], ball: true, tone: "accent", key: true },
  ],
  meeting: (o, group) => [...screen(at(o, 4, 6), 76, 76), ...keys(at(o, 11, 15, 8), 4, 3, [12, 12], { gap: 4.6, group, on: [5], tick: false }), ...person(at(o, 0, 46), 0.95), ...person(at(o, 52, 48), 0.95, true)],
  mail: (o) => [
    pad(o), block(at(o, 6, 16, 9), [66, 7, 46], { cut: "front", r: 5, tone: "tint", key: true }),
    block(at(o, 2, 38, 7), [70, 8, 48], { cut: "front", r: 5, key: true, marks: [{ line: [[3, 44], [35, 19], [67, 44]], bold: true }, { line: [[4, 5], [25, 26]] }, { line: [[66, 5], [45, 26]] }] }),
  ],
  bridge: (o) => [
    pad(o), ...[0, 44].flatMap((dx, i): Solid[] => [
      block(at(o, dx + 4, 22, 5), [26, 28, 20], { key: true, on: i === 1, marks: [{ on: "front", circle: [8, 10, 2.4], fill: "accent" }, { on: "front", line: [[14, 10], [21, 10]], bold: true }] }),
      block(at(o, dx + 11, 30, 25), [12, 12, 22], { round: true, tone: "accent" }),
    ]),
    block(at(o, 11, 31, 47), [56, 10, 9], { cut: "front", r: 4, tone: "paper", key: true }),
  ],
  broadcast: (o, group) => [...phone(at(o, 4, 24), 38, 76), ...keys(at(o, 10, 31, 16), 1, 3, [26, 13], { group, on: [0], tick: false }), ...bubble(at(o, 46, 40, 34), 40, 34, 2), ...bubble(at(o, 40, 8, 48), 42, 34, 2, "tint")],
  lock: (o) => [pad(o), ring(at(o, 19, 32, 34), 40, 13, { tone: "tint" }), block(at(o, 11, 28, 5), [56, 18, 46], { cut: "front", r: 8, key: true, marks: [{ circle: [28, 26, 6.5], fill: "accent" }, { line: [[28, 20], [28, 11]], bold: true }] })],
  metrics: (o) => [pad(o), ...bars(at(o, 7, 8, 5), [20, 34, 48, 66], 12, 5, [3]), ...tiles(at(o, 7, 34, 5), 4, 2, [12, 13], { gap: 5, height: 4, on: [2] })],
  tools: (o, group) => [pad(o, 80, 78), ...tiles(at(o, 7, 7, 5), 3, 3, [19, 18], { gap: 4.5, height: 10, group, on: [4] }), block(at(o, 30, 30, 15), [19, 18, 9], { r: 4, tone: "accent", key: true })],
  billing: (o) => [pad(o), ...coins(at(o, 6, 6, 5), 6, 30), ...coins(at(o, 42, 10, 5), 3, 28), block(at(o, 16, 44, 5), [54, 24, 5], { r: 4, key: true, marks: [{ rect: [5, 5, 10, 8, 2], fill: "accent" }, { line: [[21, 9], [47, 9]], bold: true }, { line: [[21, 16], [38, 16]] }] })],
  shield: (o) => [pad(o), ...shield(at(o, 11, 32, 7), 56, 70)],
  talk: (o) => [...person(at(o, 6, 40), 1.05), ...person(at(o, 54, 6), 1.05, true), ...bubble(at(o, 0, 18, 46), 46, 36, 2), ...bubble(at(o, 34, 52, 26), 46, 36, 2, "tint")],
  people: (o) => [block(at(o, 20, 18), [40, 38, 13], { round: true, tone: "tint" }), ...[[0, 6], [54, 0], [58, 44], [8, 50]].flatMap(([dx, dy], i) => person(at(o, dx!, dy!), 0.9, i === 1)), ...papers(at(o, 30, 26, 13), 20, 22, 1, 0)],
  path: (o) => [0, 1, 2, 3].flatMap((i): Solid[] => [block(at(o, i * 19, 14), [19, 46, 9 + i * 13], { r: 2, tone: i === 3 ? "paper" : "tint", key: true })]).concat(person(at(o, 57, 26, 48), 0.85, true)),
  gallery: (o) => [...screen(at(o, 0, 12), 82, 82), block(at(o, 7, 21, 34), [38, 3, 26], { cut: "front", r: 3, tone: "tint", key: true, marks: [{ line: [[4, 5], [14, 17], [21, 9], [27, 14], [34, 5]], bold: true }] }), ...keys(at(o, 50, 21, 34), 1, 2, [25, 10], { gap: 6, tick: false }), ...keys(at(o, 7, 21, 8), 3, 1, [20, 19], { gap: 4, on: [1] })],
  network: (o) => {
    const spots: [number, number, number][] = [[31, 6, 30], [2, 46, 18], [58, 44, 18]];
    return [pad(o), ...spots.flatMap(([dx, dy, h], i): Solid[] => [block(at(o, dx + 7, dy + 7, 5), [6, 6, h], { round: true, tone: "accent" }), { at: at(o, dx, dy, 5 + h), size: [20, 20, 20], ball: true, tone: i ? "tint" : "paper", key: true }]), ...coins(at(o, 27, 36, 5), 2, 24)];
  },
} satisfies Record<string, Make>;

export type Device = keyof typeof devices;

/** What each product looks like. */
export const products: Readonly<Record<string, Device>> = {
  kadr: "board", niroo: "agent", fori: "broadcast", ahanroba: "search", pazira: "review", moaref: "network",
  tik: "shield", tavan: "tools", shafaf: "billing", vaght: "meeting", sohbat: "talk",
  tajrobe: "people", jooya: "mail", separ: "lock", masir: "path", jaryan: "bridge", vitrin: "gallery",
};

const layouts: Readonly<Record<number, readonly Vec3[]>> = {
  1: [[20, 22, 0]],
  2: [[16, 98, 0], [124, 14, 0]],
  3: [[16, 14, 0], [14, 104, 0], [124, 12, 0]],
  4: [[16, 14, 0], [14, 104, 0], [124, 12, 0], [126, 106, 0]],
};
const roads: Readonly<Record<number, readonly (readonly Vec3[])[]>> = {
  2: [[[56, 98, 0], [56, 50, 0], [124, 50, 0]]],
  3: [[[100, 50, 0], [112, 50, 0], [112, 97, 0], [166, 97, 0], [166, 126, 0]], [[96, 144, 0], [146, 144, 0]], [[166, 88, 0], [166, 126, 0]]],
  4: [[[54, 104, 0], [54, 90, 0]], [[100, 50, 0], [124, 50, 0]], [[166, 88, 0], [166, 106, 0]]],
};

export interface Placed {
  id: string;
  device: Device;
}

/** One to four devices on one floor: the first at the back, then left, right and front. */
export function deviceScene(items: readonly (Device | Placed)[]): Scene {
  const count = Math.min(items.length, 4);
  const parts: Part[] = items.slice(0, 4).map((item, i) => {
    const { id, device } = typeof item === "string" ? { id: item, device: item } : item;
    const o = layouts[count]![i]!;
    const solids = devices[device](o, id);
    const top = Math.max(...solids.map((solid) => solid.at[2] + solid.size[2]));
    return { id, solids, pin: [o[0] + 40, o[1] + 34, top + 6], float: count === 1 ? 1.1 : 1.6 };
  });
  if (count === 1) return { parts: [floor(120, 116), ...parts] };
  if (count === 3) parts.push({ id: "hub", solids: [block([146, 126, 0], [40, 36, 7], { round: true, tone: "tint", key: true }), block([156, 134, 7], [20, 20, 9], { round: true, tone: "accent", key: true })] });
  return { parts: [floor(), ...parts], flows: roads[count] ?? [] };
}

/** Each row shows the subject of the handbook, its main workflow and the API it uses. */
const guides: Readonly<Record<string, readonly [Device, Device, Device]>> = {
  kadr: ["cardfile", "workflow", "terminal"],
  niroo: ["journal", "agent", "relay"],
  fori: ["campus", "booking", "terminal"],
  ahanroba: ["radar", "agent", "network"],
  pazira: ["contract", "approval", "relay"],
  moaref: ["reward", "people", "bridge"],
  tik: ["certificate", "scanner", "lock"],
  tavan: ["journal", "approval", "terminal"],
  shafaf: ["receipt", "calculator", "relay"],
  vaght: ["calendar", "booking", "bridge"],
  sohbat: ["microphone", "interview", "relay"],
  tajrobe: ["people", "calendar", "terminal"],
  jooya: ["inbox", "agent", "bridge"],
  separ: ["balance", "compare", "lock"],
  masir: ["learning", "goal", "relay"],
  jaryan: ["report", "radar", "terminal"],
  vitrin: ["identity", "scanner", "network"],
};

export function productGuide(product: string): Scene {
  const set = Object.prototype.hasOwnProperty.call(guides, product) ? guides[product] : undefined;
  return deviceScene([
    { id: "handbook", device: set?.[0] ?? "journal" },
    { id: "workflows", device: set?.[1] ?? "workflow" },
    { id: "api", device: set?.[2] ?? "terminal" },
  ]);
}
