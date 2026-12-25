import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mountScene, renderScene } from "../iso/engine";
import { keys, person, scene, screen } from "../iso/kit";

const demo = scene([
  { id: "times", solids: [...screen([90, 34, 0], 112, 108), ...keys([102, 43, 14], 2, 2, [20, 18], { on: [1], group: "time" })] },
  { id: "who", solids: person([30, 120, 0]) },
], [[[40, 60, 0], [120, 60, 0]]]);

let frames: FrameRequestCallback[] = [];
const run = (count: number) => {
  for (let i = 0; i < count; i++) {
    const due = frames;
    frames = [];
    for (const frame of due) frame(1000 + i * 16);
  }
};
let calm = false;

beforeEach(() => {
  frames = [];
  calm = false;
  vi.stubGlobal("requestAnimationFrame", (f: FrameRequestCallback) => frames.push(f));
  vi.stubGlobal("cancelAnimationFrame", () => {});
  vi.stubGlobal("matchMedia", () => ({ matches: calm, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal("IntersectionObserver", class { observe() {} disconnect() {} });
});
afterEach(() => vi.unstubAllGlobals());

function mount(options = {}) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.innerHTML = renderScene(demo);
  document.body.append(svg);
  return { svg, live: mountScene(svg, demo, options) };
}
const pointer = (type: string, target: Element, x = 0) =>
  target.dispatchEvent(new MouseEvent(type, { bubbles: true, clientX: x, clientY: 0 }));

describe("isometric scenes", () => {
  it("draws the same picture every time, without broken numbers", () => {
    expect(renderScene(demo)).toBe(renderScene(demo));
    expect(renderScene(demo)).not.toMatch(/NaN|undefined|Infinity/);
  });

  it("draws the screen behind its keys", () => {
    const { svg } = mount();
    const order = [...svg.querySelectorAll('[data-part="times"]')];
    expect(order[0]!.hasAttribute("data-key")).toBe(false);
    expect(order.slice(1).every((piece) => piece.hasAttribute("data-key"))).toBe(true);
  });

  it("keeps one key pressed in a group and reports the part", () => {
    const pressed = vi.fn();
    const { svg } = mount({ onPress: pressed });
    const [a, b] = svg.querySelectorAll('[data-part="times"][data-key]');
    for (const key of [a!, b!]) {
      pointer("pointerdown", key.firstElementChild!);
      pointer("pointerup", key.firstElementChild!);
    }
    expect(svg.querySelectorAll('[data-part="times"][data-on]')).toHaveLength(1);
    expect(b!.hasAttribute("data-on")).toBe(true);
    expect(pressed).toHaveBeenCalledWith("times");
  });

  it("raises the part under the pointer and lets it down again", () => {
    const hover = vi.fn();
    const { svg } = mount({ onHover: hover });
    const piece = svg.querySelector('[data-part="who"]')!;
    pointer("pointermove", piece.firstElementChild!);
    expect(hover).toHaveBeenLastCalledWith("who");
    run(120);
    const raised = Number(/translate\(\S+ (-?[\d.]+)\)/.exec(piece.getAttribute("transform")!)![1]);
    expect(raised).toBeLessThan(-4);
    pointer("pointerleave", svg);
    run(200);
    expect(Math.abs(Number(/translate\(\S+ (-?[\d.]+)\)/.exec(piece.getAttribute("transform")!)![1]))).toBeLessThan(0.3);
  });

  it("stands still when people ask for less motion", () => {
    calm = true;
    mount();
    run(5);
    expect(frames).toHaveLength(0);
  });

  it("moves by itself slowly, and rests after a while until somebody touches it", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] }); // the frames below are this test's own
    const { svg } = mount();
    let now = 1000;
    let drawn = 0;
    const live = (ms: number) => {
      for (const end = now + ms; now < end; now += 16) {
        const due = frames;
        frames = [];
        drawn += due.length;
        for (const frame of due) frame(now);
        vi.advanceTimersByTime(16);
      }
    };
    live(5000);
    drawn = 0;
    live(1000);
    expect(drawn).toBeGreaterThan(8);
    expect(drawn).toBeLessThan(30);
    document.body.setAttribute("data-scroll-locked", "1");
    live(1500);
    drawn = 0;
    live(1000);
    expect(drawn).toBeLessThan(5);
    document.body.removeAttribute("data-scroll-locked");
    live(20_000);
    drawn = 0;
    live(1000);
    expect(drawn).toBe(0);
    pointer("pointermove", svg);
    live(1000);
    expect(drawn).toBeGreaterThan(8);
    vi.useRealTimers();
  });
});
