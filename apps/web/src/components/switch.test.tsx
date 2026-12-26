import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { Switch } from "@resana/ui/switch";
import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

const css = readFileSync(resolve(process.cwd(), "../../packages/ui/src/styles.css"), "utf8");

/** The last two definitions of a colour are the ones in use: light, then dark. */
function colours(name: string) {
  return [...css.matchAll(new RegExp(`^\\s*--${name}: (#[0-9a-f]{6});`, "gm"))].slice(-2).map((match) => match[1]!);
}

function light(hex: string) {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const part = Number.parseInt(hex.slice(at, at + 2), 16) / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(one: string, two: string) {
  const [low, high] = [light(one), light(two)].sort((a, b) => a - b) as [number, number];
  return (high + 0.05) / (low + 0.05);
}

it("shows at a glance whether a switch is on, in both themes", () => {
  render(<Switch aria-label="on" checked />);
  const root = screen.getByRole("switch", { name: "on" });
  expect(root).toHaveClass("bg-line-strong", "data-[state=checked]:bg-fg");
  expect(root.firstElementChild).toHaveClass("data-[state=checked]:bg-bg");

  const on = colours("fg");
  const off = colours("line-strong");
  const knob = colours("bg");
  expect([on.length, off.length, knob.length]).toEqual([2, 2, 2]);
  for (const theme of [0, 1]) {
    expect(contrast(on[theme]!, off[theme]!)).toBeGreaterThan(3);
    expect(contrast(on[theme]!, knob[theme]!)).toBeGreaterThan(3);
  }
});
