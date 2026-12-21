"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { type Mounted, mountScene, renderScene, type Scene, VIEW } from "./engine";

export interface IsoPictureProps {
  /** Keep it stable between renders: a constant or a memo. */
  scene: Scene;
  /** The raised part, when another control chooses it. */
  active?: string | null;
  onHover?: (id: string | null) => void;
  onPress?: (id: string) => void;
  className?: string;
  /** Elements with `data-pin="<part id>"` stay over their part. */
  children?: ReactNode;
}

/** A scene on its own. The words and controls belong to the page, so the drawing is hidden from screen readers. */
export function IsoPicture({ scene, active = null, onHover, onPress, className = "", children }: IsoPictureProps) {
  const svg = useRef<SVGSVGElement>(null);
  const mounted = useRef<Mounted>(null);
  const calls = useRef({ onHover, onPress });
  useEffect(() => {
    calls.current = { onHover, onPress };
  });
  useEffect(() => {
    if (!svg.current) return;
    const pins = new Map([...svg.current.parentElement!.querySelectorAll<HTMLElement>("[data-pin]")].map((node) => [node.dataset.pin!, node]));
    mounted.current = mountScene(svg.current, scene, {
      pins,
      onHover: (id) => calls.current.onHover?.(id),
      onPress: (id) => calls.current.onPress?.(id),
    });
    return () => mounted.current?.destroy();
  }, [scene]);
  useEffect(() => mounted.current?.focus(active), [active, scene]);
  return (
    <div className={`iso-stage ${className}`}>
      <svg ref={svg} aria-hidden className="iso-scene" viewBox={`0 0 ${VIEW[0]} ${VIEW[1]}`} dangerouslySetInnerHTML={{ __html: renderScene(scene) }} />
      {children}
    </div>
  );
}
