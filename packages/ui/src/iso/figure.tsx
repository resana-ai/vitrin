"use client";

import { type ComponentType, type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { type Mounted, mountScene, renderScene, type Scene, VIEW } from "./engine";

export interface IsoStep {
  /** The part of the scene this belongs to. */
  id: string;
  label: string;
  description?: string;
  href?: string;
  icon: ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
}

export interface IsoFigureProps {
  scene: Scene;
  /** What the parts are, in reading order; each gets a button over its part. */
  steps: readonly IsoStep[];
  /** Names the group of buttons. */
  label: string;
  /** Tells people how to use it; shown to screen readers. */
  hint?: string;
  /** Link renderer for the text alternatives, one per destination. */
  renderLink?: (step: IsoStep) => ReactNode;
  className?: string;
  size?: "hero" | "panel";
}

/** An isometric scene whose every piece answers to the pointer, touch and keyboard. */
export function IsoFigure({ scene, steps, label, hint, renderLink, className = "", size = "hero" }: IsoFigureProps) {
  const svg = useRef<SVGSVGElement>(null);
  const pins = useRef(new Map<string, HTMLElement>());
  const mounted = useRef<Mounted | null>(null);
  const [near, setNear] = useState<string | null>(null);
  const [chosen, setChosen] = useState(steps[0]?.id ?? "");
  const markup = useMemo(() => ({ __html: renderScene(scene) }), [scene]);

  useEffect(() => {
    if (!svg.current) return;
    const live = mountScene(svg.current, scene, {
      pins: pins.current,
      onHover: setNear,
      onPress: (id) => setChosen(id),
    });
    mounted.current = live;
    return () => {
      live.destroy();
      mounted.current = null;
    };
  }, [scene]);

  const known = (id: string | null) => steps.find((step) => step.id === id);
  const step = known(near) ?? known(chosen) ?? steps[0];
  return (
    <figure className={`iso-figure ${className}`} data-size={size}>
      <div className="iso-stage" role="group" aria-label={label} aria-description={hint}>
        <svg ref={svg} className="iso-scene" viewBox={`0 0 ${VIEW[0]} ${VIEW[1]}`} aria-hidden="true" dangerouslySetInnerHTML={markup} />
        {steps.map((item) => (
          <button
            key={item.id}
            type="button"
            ref={(node) => {
              if (node) pins.current.set(item.id, node);
              else pins.current.delete(item.id);
            }}
            className="iso-pin"
            data-near={near === item.id || undefined}
            aria-pressed={chosen === item.id}
            aria-label={item.label}
            title={hint}
            onPointerEnter={() => {
              mounted.current?.focus(item.id);
              setNear(item.id);
            }}
            onPointerLeave={() => {
              mounted.current?.focus(null);
              setNear(null);
            }}
            onFocus={() => {
              mounted.current?.focus(item.id);
              setNear(item.id);
            }}
            onBlur={() => {
              mounted.current?.focus(null);
              setNear(null);
            }}
            onClick={() => setChosen(item.id)}
            onKeyDown={(event) => {
              const by = event.key === "ArrowLeft" ? 0.25 : event.key === "ArrowRight" ? -0.25 : 0;
              if (!by) return;
              event.preventDefault();
              if (event.shiftKey) {
                mounted.current?.turn(by);
                return;
              }
              const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
              const index = steps.indexOf(item);
              const offset = (event.key === "ArrowRight") !== rtl ? 1 : -1;
              const next = steps[(index + offset + steps.length) % steps.length];
              if (next) pins.current.get(next.id)?.focus();
            }}
          >
            <item.icon aria-hidden />
          </button>
        ))}
      </div>
      {step ? (
        <figcaption>
          {step.href && renderLink ? null : <strong>{step.label}</strong>}
          {step.description ? <span aria-live="polite">{step.description}</span> : null}
          {renderLink && steps.some((item) => item.href) ? (
            <ul className="iso-routes">
              {steps.map((item) => item.href ? (
                <li
                  key={item.id}
                  data-active={item.id === step.id || undefined}
                  onFocus={() => { setNear(item.id); mounted.current?.focus(item.id); }}
                  onBlur={() => { setNear(null); mounted.current?.focus(null); }}
                >
                  {renderLink(item)}
                </li>
              ) : null)}
            </ul>
          ) : null}
        </figcaption>
      ) : null}
    </figure>
  );
}
