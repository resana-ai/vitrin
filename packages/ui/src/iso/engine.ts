/**
 * Resana's isometric illustrations: a tiny 3D engine drawn as SVG, without dependencies.
 * A scene is data (parts made of prisms with drawings on their faces). `renderScene` is pure, so the
 * server can send the finished picture; `mountScene` makes every piece react: it rises under the
 * pointer, can be pressed, and the whole scene turns when dragged. Core serves the same file.
 *
 * World: x runs to the lower right, y to the lower left, z up. Faces people see: top, front (+y), side (+x).
 */

export type Vec3 = readonly [number, number, number];
type Pt = readonly [number, number];
export type Tone = "paper" | "tint" | "depth" | "accent" | "ink";

/** A drawing on a face, in the face's own units: u to the right, v up (on top: u along x, v along y). */
export interface Mark {
  on?: "top" | "front" | "side";
  line?: readonly Pt[];
  rect?: readonly [u: number, v: number, w: number, h: number, r?: number];
  circle?: readonly [u: number, v: number, r: number];
  fill?: Tone;
  bold?: boolean;
  dash?: boolean;
  /** Only drawn while the piece is pressed. */
  when?: "on";
}

export interface Solid {
  at: Vec3;
  /** width (x), depth (y), height (z) */
  size: Vec3;
  /** Corner radius, on the plane the piece is cut from: `top` for things that lie, `front`/`side` for things that stand. */
  r?: number;
  cut?: "top" | "front" | "side";
  round?: boolean;
  /** A ball as wide as the piece. */
  ball?: boolean;
  /** Any outline instead of a rectangle: points from 0 to 1, counter-clockwise. */
  poly?: readonly Pt[];
  tone?: Tone;
  marks?: readonly Mark[];
  /** Reacts on its own: rises near the pointer and keeps a pressed state. */
  key?: boolean;
  /** Pressing one releases the others with the same name. */
  group?: string;
  on?: boolean;
}

export interface Part {
  id: string;
  solids: readonly Solid[];
  /** Where its button sits. */
  pin?: Vec3;
  /** Idle movement up and down. */
  float?: number;
}

export interface Scene {
  parts: readonly Part[];
  /** Small cubes that travel along these floor paths: work moving between the parts. */
  flows?: readonly (readonly Vec3[])[];
}

const HOME = Math.PI / 4;
const SWING = 0.6;
const TILT = Math.sin(Math.PI / 5.4);
const RISE = Math.cos(Math.PI / 5.4);
export const VIEW = [480, 372] as const;

/** The middle of the floor (see `floor` in kit.ts); scenes turn around it. */
const MIDDLE = [110, 95] as const;

/** A direction in the world as a direction on the screen. */
const direct = (p: Vec3, yaw: number): Pt => {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  return [p[0] * c - p[1] * s, (p[0] * s + p[1] * c) * TILT - p[2] * RISE];
};
const project = (p: Vec3, yaw: number): Pt => direct([p[0] - MIDDLE[0], p[1] - MIDDLE[1], p[2]], yaw);

/** A rounded rectangle (or an ellipse) as points, counter-clockwise from the origin corner. */
function outline(w: number, h: number, r: number, round: boolean): Pt[] {
  if (round) return Array.from({ length: 28 }, (_, i) => {
    const a = (i / 28) * Math.PI * 2;
    return [w / 2 + (Math.cos(a) * w) / 2, h / 2 + (Math.sin(a) * h) / 2] as const;
  });
  const k = Math.min(r, w / 2, h / 2);
  if (k <= 0) return [[0, 0], [w, 0], [w, h], [0, h]];
  const corner = (cx: number, cy: number, from: number) =>
    [0, 1, 2, 3, 4].map((i) => {
      const a = from + (i / 4) * (Math.PI / 2);
      return [cx + Math.cos(a) * k, cy + Math.sin(a) * k] as const;
    });
  return [
    ...corner(k, k, Math.PI),
    ...corner(w - k, k, -Math.PI / 2),
    ...corner(w - k, h - k, 0),
    ...corner(k, h - k, Math.PI / 2),
  ];
}

interface Shape {
  /** Class → path data, in drawing order. */
  paths: [string, string][];
  centre: Pt;
}

const fmt = (n: number) => String(Math.round(n * 10) / 10);
const pathOf = (points: readonly Pt[], close = true) =>
  points.length ? `M${points.map((p) => `${fmt(p[0])} ${fmt(p[1])}`).join("L")}${close ? "Z" : ""}` : "";

function shape(solid: Solid, yaw: number): Shape {
  const [w, d, h] = solid.size;
  const cut = solid.cut ?? "top";
  const [x, y, z] = solid.at;
  if (solid.ball) {
    const middle = project([x + w / 2, y + d / 2, z + h / 2], yaw);
    const arc = (r: number, from: number, to: number, dx = 0, dy = 0) =>
      Array.from({ length: 25 }, (_, i) => {
        const angle = from + ((to - from) * i) / 24;
        return [middle[0] + dx + Math.cos(angle) * r, middle[1] + dy + Math.sin(angle) * r] as const;
      });
    const r = w / 2;
    const shade = [...arc(r, -0.9, 2.2), ...arc(r * 0.98, 2.2, -0.9, -r * 0.34, -r * 0.2)];
    return {
      paths: [
        [`iso-cap iso-${solid.tone ?? "paper"}`, pathOf(arc(r, 0, Math.PI * 2))],
        [`iso-right iso-${solid.tone ?? "paper"}`, pathOf(shade)],
        ["iso-edge", pathOf(arc(r, 0, Math.PI * 2))],
      ],
      centre: middle,
    };
  }
  // The profile (a, b) is pushed along the third axis; `near` is the face people see.
  const [a, b, depth] = cut === "top" ? [w, d, h] : cut === "front" ? [w, h, d] : [d, h, w];
  const place = (u: number, v: number, t: number): Vec3 =>
    cut === "top" ? [x + u, y + v, z + t] : cut === "front" ? [x + u, y + t, z + v] : [x + t, y + d - u, z + v];
  const at = (u: number, v: number, t: number) => project(place(u, v, t), yaw);
  const ring = solid.poly ? solid.poly.map((p) => [p[0] * a, p[1] * b] as const) : outline(a, b, solid.r ?? 0, solid.round ?? false);
  const toward: Vec3 = [Math.sin(yaw) * RISE, Math.cos(yaw) * RISE, TILT];
  const sides: Record<"left" | "right" | "up", string> = { left: "", right: "", up: "" };
  const visible = ring.map((p, i) => {
    const q = ring[(i + 1) % ring.length]!;
    const [nu, nv] = [q[1] - p[1], p[0] - q[0]];
    const o = place(0, 0, 0);
    const n = place(nu, nv, 0).map((value, axis) => value - o[axis]!) as unknown as Vec3;
    const seen = n[0] * toward[0] + n[1] * toward[1] + n[2] * toward[2] > 1e-6;
    if (seen) {
      const tone = n[2] > Math.abs(n[0]) + Math.abs(n[1]) ? "up" : n[0] > n[1] ? "right" : "left";
      sides[tone] += pathOf([at(p[0], p[1], 0), at(q[0], q[1], 0), at(q[0], q[1], depth), at(p[0], p[1], depth)]);
    }
    return seen;
  });
  let edge = "";
  ring.forEach((p, i) => {
    const before = visible[(i + ring.length - 1) % ring.length]!;
    if (visible[i]) edge += pathOf([at(p[0], p[1], 0), at(...ring[(i + 1) % ring.length]!, 0)], false);
    if (before !== visible[i] || (visible[i] && !solid.r && !solid.round)) edge += pathOf([at(p[0], p[1], 0), at(p[0], p[1], depth)], false);
  });
  const tone = solid.tone ?? "paper";
  const paths: [string, string][] = [
    [`iso-left iso-${tone}`, sides.left],
    [`iso-right iso-${tone}`, sides.right],
    [`iso-up iso-${tone}`, sides.up],
    ["iso-edge", edge],
    [`iso-cap iso-${tone}`, pathOf(ring.map((p) => at(p[0], p[1], depth)))],
  ];
  for (const mark of solid.marks ?? []) {
    const on = mark.on ?? cut;
    const put = (u: number, v: number): Pt =>
      project(on === "top" ? [x + u, y + v, z + h] : on === "front" ? [x + u, y + d, z + v] : [x + w, y + d - u, z + v], yaw);
    const points = mark.line
      ? mark.line
      : mark.circle
        ? outline(mark.circle[2] * 2, mark.circle[2] * 2, 0, true).map((p) => [p[0] + mark.circle![0] - mark.circle![2], p[1] + mark.circle![1] - mark.circle![2]] as const)
        : mark.rect
          ? outline(mark.rect[2], mark.rect[3], mark.rect[4] ?? 0, false).map((p) => [p[0] + mark.rect![0], p[1] + mark.rect![1]] as const)
          : [];
    const name = ["iso-mark", mark.fill && `iso-fill-${mark.fill}`, mark.bold && "iso-bold", mark.dash && "iso-dash", mark.when && "iso-when-on"];
    paths.push([name.filter(Boolean).join(" "), pathOf(points.map((p) => put(p[0], p[1])), !mark.line)]);
  }
  return { paths: paths.filter(([, data]) => data), centre: project([x + w / 2, y + d / 2, z + h / 2], yaw) };
}

/** Back to front. Pieces are axis-aligned, so for any two one axis tells which hides the other. */
function order(solids: readonly Solid[]): number[] {
  const after = (a: Solid, b: Solid) => {
    const e = 0.01;
    if (a.at[2] >= b.at[2] + b.size[2] - e) return true;
    if (b.at[2] >= a.at[2] + a.size[2] - e) return false;
    if (a.at[0] >= b.at[0] + b.size[0] - e) return true;
    if (b.at[0] >= a.at[0] + a.size[0] - e) return false;
    return a.at[1] >= b.at[1] + b.size[1] - e;
  };
  const done = new Set<number>();
  const busy = new Set<number>();
  const result: number[] = [];
  const overlaps = (a: Solid, b: Solid) => {
    const box = (s: Solid) => {
      const xs: number[] = [];
      const ys: number[] = [];
      for (const dx of [0, 1]) for (const dy of [0, 1]) for (const dz of [0, 1]) {
        const p = project([s.at[0] + dx * s.size[0], s.at[1] + dy * s.size[1], s.at[2] + dz * s.size[2]], HOME);
        xs.push(p[0]);
        ys.push(p[1]);
      }
      return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)] as const;
    };
    const [p, q] = [box(a), box(b)];
    const pad = 24; // pieces also move and the scene turns
    return p[0] < q[1] + pad && q[0] < p[1] + pad && p[2] < q[3] + pad && q[2] < p[3] + pad;
  };
  const visit = (i: number) => {
    if (done.has(i) || busy.has(i)) return;
    busy.add(i);
    solids.forEach((other, j) => {
      if (i !== j && overlaps(solids[i]!, other) && after(solids[i]!, other)) visit(j);
    });
    busy.delete(i);
    done.add(i);
    result.push(i);
  };
  solids.forEach((_, i) => visit(i));
  return result;
}

interface Flat {
  solid: Solid;
  part: number;
}

function prepare(scene: Scene) {
  const flat: Flat[] = scene.parts.flatMap((part, index) => part.solids.map((solid) => ({ solid, part: index })));
  const sorted = order(flat.map((item) => item.solid)).map((i) => flat[i]!);
  let [left, right, top, bottom] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const yaw of [HOME - SWING, HOME, HOME + SWING]) for (const { solid } of flat) {
    for (const dx of [0, 1]) for (const dy of [0, 1]) for (const dz of [0, 1]) {
      const p = project([solid.at[0] + dx * solid.size[0], solid.at[1] + dy * solid.size[1], solid.at[2] + dz * solid.size[2]], yaw);
      left = Math.min(left, p[0]);
      right = Math.max(right, p[0]);
      top = Math.min(top, p[1]);
      bottom = Math.max(bottom, p[1]);
    }
  }
  const scale = Math.min((VIEW[0] - 16) / (right - left), (VIEW[1] - 40) / (bottom - top));
  const move: Pt = [VIEW[0] / 2 - ((left + right) / 2) * scale, VIEW[1] / 2 + 10 - ((top + bottom) / 2) * scale];
  return { sorted, scale, move };
}

function svgAttribute(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

/** The scene at rest, as SVG markup for inside `<svg viewBox="0 0 480 372">`. */
export function renderScene(scene: Scene): string {
  const { sorted, scale, move } = prepare(scene);
  const pieces = sorted.map(({ solid, part }, i) => {
    const drawn = shape(solid, HOME).paths.map(([name, data]) => `<path class="${svgAttribute(name)}" d="${svgAttribute(data)}"/>`).join("");
    return `<g class="iso-piece" data-i="${i}" data-part="${svgAttribute(scene.parts[part]!.id)}"${solid.key ? ' data-key=""' : ""}${solid.on ? ' data-on=""' : ""}>${drawn}</g>`;
  });
  // The floor is drawn first; what travels on it comes right after.
  return `<g class="iso-world" transform="translate(${fmt(move[0])} ${fmt(move[1])}) scale(${Math.round(scale * 1000) / 1000})">${pieces[0] ?? ""}<g class="iso-flows"></g>${pieces.slice(1).join("")}</g>`;
}

export interface MountOptions {
  /** The part under the pointer or focus, or null. */
  onHover?: (id: string | null) => void;
  /** A part was pressed. */
  onPress?: (id: string) => void;
  /** Buttons to keep over their parts, by part id. */
  pins?: ReadonlyMap<string, HTMLElement>;
}

export interface Mounted {
  /** Raises a part, as the pointer would. */
  focus: (id: string | null) => void;
  turn: (by: number) => void;
  destroy: () => void;
}

/** The movement nobody asked for: at most this often, and for this long after the last touch or return to view. */
const AMBIENT_GAP = 42;
const AMBIENT_FOR = 20_000;
/** Behind an open dialog nothing moves, so that opening and using it stays quick. */
const covered = () => document.body.hasAttribute("data-scroll-locked") || document.querySelector("dialog[open]") !== null;

/** Brings the markup of `renderScene` to life. */
export function mountScene(svg: SVGSVGElement, scene: Scene, options: MountOptions = {}): Mounted {
  const { sorted, scale, move } = prepare(scene);
  const pieces = [...svg.querySelectorAll<SVGGElement>(".iso-piece")];
  const flowLayer = svg.querySelector<SVGGElement>(".iso-flows");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let yaw = HOME;
  let yawTo = HOME;
  let yawSpeed = 0;
  let pointer: Pt | null = null;
  let hovered: string | null = null;
  let held: string | null = null;
  let drag: { x: number; from: number; moved: boolean; id: number } | null = null;
  let frame = 0;
  let last = 0;
  let timer = 0;
  let clock = 0;
  let restAt = 0;
  let seen = true;
  const centres = sorted.map(({ solid }) => shape(solid, HOME).centre);
  const lift = sorted.map((_, i) => (calm.matches ? 0 : 14 + (i % 5) * 5));
  const speed = sorted.map(() => 0);
  const dip = sorted.map(() => 0);

  const cubes = (scene.flows ?? []).flatMap((route, r) =>
    [0, 0.5].map((offset) => {
      const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
      g.setAttribute("class", "iso-cube");
      flowLayer?.append(g);
      const lengths = route.slice(1).map((p, i) => Math.hypot(p[0] - route[i]![0], p[1] - route[i]![1], p[2] - route[i]![2]));
      return { g, route, lengths, total: lengths.reduce((a, b) => a + b, 0), offset: offset + r * 0.17 };
    }),
  );

  const drawPaths = (g: Element, paths: [string, string][]) => {
    // The number of visible faces can change while turning, so paths are matched by position and class.
    paths.forEach(([name, data], i) => {
      let path = g.children[i];
      if (!path) {
        path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        g.append(path);
      }
      if (path.getAttribute("class") !== name) path.setAttribute("class", name);
      path.setAttribute("d", data);
    });
    while (g.children.length > paths.length) g.lastElementChild!.remove();
  };
  const redraw = () => {
    sorted.forEach(({ solid }, i) => {
      const next = shape(solid, yaw);
      centres[i] = next.centre;
      if (pieces[i]) drawPaths(pieces[i], next.paths);
    });
    for (const cube of cubes) drawPaths(cube.g, shape({ at: [MIDDLE[0] - 3.5, MIDDLE[1] - 3.5, 0], size: [7, 7, 7], tone: "accent" }, yaw).paths);
  };
  const placePins = () => {
    for (const part of scene.parts) {
      const pin = options.pins?.get(part.id);
      if (!pin) continue;
      const first = part.solids[0]!;
      const p = project(part.pin ?? [first.at[0] + first.size[0] / 2, first.at[1] + first.size[1] / 2, first.at[2] + first.size[2]], yaw);
      pin.style.left = `${((p[0] * scale + move[0]) / VIEW[0]) * 100}%`;
      pin.style.top = `${((p[1] * scale + move[1]) / VIEW[1]) * 100}%`;
    }
  };

  const step = (now: number) => {
    frame = 0;
    const dt = Math.min(0.034, last ? (now - last) / 1000 : 0.016);
    restAt ||= now + AMBIENT_FOR;
    const waits = !calm.matches && now < restAt && (cubes.length > 0 || scene.parts.some((part) => part.float));
    const ambient = waits && !covered();
    if (ambient && last) clock += Math.min(100, now - last);
    last = now;
    const still = calm.matches;
    if (!drag) yawTo += (HOME - yawTo) * Math.min(1, dt * 0.9);
    if (still) {
      if (yaw !== HOME) {
        yaw = HOME;
        redraw();
      }
      yawTo = HOME;
      yawSpeed = 0;
    }
    else {
      yawSpeed += ((yawTo - yaw) * 90 - yawSpeed * 15) * dt;
      yaw += yawSpeed * dt;
    }
    let moving = Math.abs(yawTo - yaw) > 0.0005 || Math.abs(HOME - yawTo) > 0.002;
    if (moving || drag) redraw();
    placePins();
    const active = hovered ?? held;
    sorted.forEach(({ solid, part }, i) => {
      const owner = scene.parts[part]!;
      let goal = owner.id === active && i > 0 ? 7 : 0;
      if (solid.key && pointer) {
        const c = centres[i]!;
        const far = ((c[0] - pointer[0]) ** 2 + (c[1] - pointer[1]) ** 2) * scale * scale;
        goal += 13 * Math.exp(-far / 1500);
      }
      if (owner.float && !still) goal += Math.sin(clock / 1100 + part * 1.7) * owner.float;
      dip[i] = dip[i]! * Math.exp(-dt * 9);
      goal -= dip[i]!;
      if (still) {
        // A media preference change can arrive in mid-spring. Stop the
        // stored motion too, or it keeps scheduling animation frames.
        goal = 0;
        dip[i] = 0;
        lift[i] = 0;
        speed[i] = 0;
      }
      else {
        speed[i] = speed[i]! + ((goal - lift[i]!) * 170 - speed[i]! * 17) * dt;
        lift[i] = lift[i]! + speed[i]! * dt;
      }
      // A part that only sways needs no quick frames.
      const sway = ambient ? (owner.float ?? 0) : 0;
      if (Math.abs(speed[i]!) > 0.05 + sway * 1.3 || Math.abs(goal - lift[i]!) > 0.05 + sway * 0.3) moving = true;
      // What lies rises; a key set in a standing panel comes out of it.
      const out = solid.key && solid.cut === "front" ? direct([0, 1, 0], yaw) : solid.key && solid.cut === "side" ? direct([1, 0, 0], yaw) : ([0, -RISE] as const);
      const by = Math.max(lift[i]!, solid.key ? -2.5 : -5);
      pieces[i]?.setAttribute("transform", `translate(${fmt(out[0] * by)} ${fmt(out[1] * by)})`);
    });
    for (const cube of cubes) {
      let along = ((still ? 0.4 : clock / 5200) + cube.offset) % 1;
      cube.g.setAttribute("opacity", String(Math.min(1, along * 8, (1 - along) * 8)));
      along *= cube.total;
      const leg = Math.max(0, cube.lengths.findIndex((length) => (along -= length) <= 0));
      const [a, b] = [cube.route[leg]!, cube.route[leg + 1]!];
      const t = 1 + along / cube.lengths[leg]!;
      const p = project([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], yaw);
      cube.g.setAttribute("transform", `translate(${fmt(p[0])} ${fmt(p[1])})`);
    }
    if (!seen || document.hidden) last = 0;
    else if (!still && (moving || drag)) frame = requestAnimationFrame(step);
    else if (waits) timer = window.setTimeout(next, ambient ? AMBIENT_GAP : 400);
    else last = 0;
  };
  const next = () => {
    clearTimeout(timer);
    timer = 0;
    if (!frame) frame = requestAnimationFrame(step);
  };
  /** Somebody touched the drawing or came back to it. */
  const wake = () => {
    restAt = 0;
    next();
  };

  const local = (event: PointerEvent): Pt => {
    const box = svg.getBoundingClientRect();
    const k = Math.min(box.width / VIEW[0], box.height / VIEW[1]) || 1;
    const ox = box.left + (box.width - VIEW[0] * k) / 2;
    const oy = box.top + (box.height - VIEW[1] * k) / 2;
    return [((event.clientX - ox) / k - move[0]) / scale, ((event.clientY - oy) / k - move[1]) / scale];
  };
  const pieceOf = (event: Event) => (event.target as Element | null)?.closest<SVGGElement>(".iso-piece") ?? null;
  const setHover = (id: string | null) => {
    if (id === hovered) return;
    hovered = id;
    svg.dataset.part = id ?? "";
    for (const g of pieces) g.toggleAttribute("data-near", id !== null && g.dataset.part === id);
    options.onHover?.(id);
  };
  const onMove = (event: PointerEvent) => {
    pointer = local(event);
    if (drag) {
      const dx = event.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) > 5) {
        drag.moved = true;
        svg.setPointerCapture(drag.id);
        svg.dataset.turning = "";
      }
      if (drag.moved) yawTo = Math.max(HOME - SWING, Math.min(HOME + SWING, drag.from - dx / 190));
    } else {
      const piece = pieceOf(event);
      setHover(piece && Number(piece.dataset.i) > 0 ? piece.dataset.part! : null);
    }
    wake();
  };
  const onDown = (event: PointerEvent) => {
    if (event.button) return;
    drag = { x: event.clientX, from: yawTo, moved: false, id: event.pointerId };
    wake();
  };
  const onUp = (event: PointerEvent) => {
    const was = drag;
    drag = null;
    delete svg.dataset.turning;
    if (was && !was.moved && event.type === "pointerup") {
      const piece = pieceOf(event);
      if (piece) press(Number(piece.dataset.i));
    }
    if (event.pointerType !== "mouse") onLeave();
    wake();
  };
  const onLeave = () => {
    if (drag?.moved) return;
    pointer = null;
    setHover(null);
    wake();
  };
  const press = (i: number) => {
    const item = sorted[i];
    if (!item || i === 0) return;
    dip[i] = 16;
    if (item.solid.key) {
      const on = !pieces[i]!.hasAttribute("data-on");
      if (item.solid.group) sorted.forEach(({ solid }, j) => solid.group === item.solid.group && pieces[j]!.removeAttribute("data-on"));
      pieces[i]!.toggleAttribute("data-on", on);
    }
    options.onPress?.(scene.parts[item.part]!.id);
  };

  const watch =
    typeof IntersectionObserver === "undefined"
      ? null
      : new IntersectionObserver(([entry]) => {
          seen = entry?.isIntersecting ?? true;
          if (seen) wake();
        });
  watch?.observe(svg);
  const events: [EventTarget, string, EventListener][] = [
    [svg, "pointermove", onMove as EventListener],
    [svg, "pointerdown", onDown as EventListener],
    [svg, "pointerup", onUp as EventListener],
    [svg, "pointercancel", onUp as EventListener],
    [svg, "pointerleave", onLeave],
    [document, "visibilitychange", wake],
    [calm, "change", wake],
  ];
  for (const [target, name, run] of events) target.addEventListener(name, run);
  redraw();
  placePins();
  svg.dataset.live = "";
  wake();

  return {
    focus(id) {
      held = id;
      for (const g of pieces) g.toggleAttribute("data-near", id !== null && g.dataset.part === id);
      wake();
    },
    turn(by) {
      if (calm.matches) return;
      yawTo = Math.max(HOME - SWING, Math.min(HOME + SWING, yawTo + by));
      wake();
    },
    destroy() {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      watch?.disconnect();
      for (const [target, name, run] of events) target.removeEventListener(name, run);
      flowLayer?.replaceChildren();
      delete svg.dataset.live;
    },
  };
}
