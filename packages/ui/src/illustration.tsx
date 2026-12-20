import type { ReactNode } from "react";
import { cn } from "./lib/cn";

export type IllustrationName = "calendar" | "inbox" | "search" | "people" | "document" | "chart" | "plane" | "shield" | "spark" | "error";

function art(name: IllustrationName): ReactNode {
  switch (name) {
    case "calendar":
      return (
        <>
          <ellipse className="il-blob" cx="80" cy="66" rx="62" ry="44"/><rect className="il-paper" x="40" y="28" width="66" height="64" rx="10"/><path className="il-tint" d="M40 46V38a10 10 0 0 1 10-10h46a10 10 0 0 1 10 10v8Z"/><path className="il-ink" d="M57 22v11M89 22v11"/><rect className="il-soft" x="50" y="55" width="8" height="8" rx="2.5"/><rect className="il-soft" x="63" y="55" width="8" height="8" rx="2.5"/><rect className="il-soft" x="76" y="55" width="8" height="8" rx="2.5"/><rect className="il-soft" x="89" y="55" width="8" height="8" rx="2.5"/><rect className="il-soft" x="50" y="68" width="8" height="8" rx="2.5"/><rect className="il-acc il-pop" x="63" y="68" width="8" height="8" rx="2.5"/><rect className="il-soft" x="76" y="68" width="8" height="8" rx="2.5"/><g className="il-float"><circle className="il-paper" cx="108" cy="86" r="17"/><path className="il-ink" d="M108 76v10l7 4"/><circle className="il-acc" cx="108" cy="86" r="2"/></g><g transform="translate(130 36) scale(1)"><path className="il-acc il-twinkle" d="M0 -5C1.1 -1.1 1.1 -1.1 5 0C1.1 1.1 1.1 1.1 0 5C-1.1 1.1 -1.1 1.1 -5 0C-1.1 -1.1 -1.1 -1.1 0 -5Z"/></g><g transform="translate(28 50) scale(0.7)"><path className="il-acc il-twinkle il-d2" d="M0 -5C1.1 -1.1 1.1 -1.1 5 0C1.1 1.1 1.1 1.1 0 5C-1.1 1.1 -1.1 1.1 -5 0C-1.1 -1.1 -1.1 -1.1 0 -5Z"/></g>
        </>
      );
    case "inbox":
      return (
        <>
          <ellipse className="il-blob" cx="80" cy="72" rx="62" ry="40"/><path className="il-paper" d="M32 68l14-28h68l14 28v20a9 9 0 0 1-9 9H41a9 9 0 0 1-9-9Z"/><path className="il-ink" d="M32 68h24a6 6 0 0 1 6 6 6 6 0 0 0 6 6h24a6 6 0 0 0 6-6 6 6 0 0 1 6-6h24"/><g className="il-float"><circle className="il-acc il-pop" cx="80" cy="36" r="15"/><path className="il-on-acc il-draw il-late" pathLength="1" d="M73 36l5 5 9-10"/></g><g transform="translate(40 28) scale(0.8)"><path className="il-acc il-twinkle" d="M0 -5C1.1 -1.1 1.1 -1.1 5 0C1.1 1.1 1.1 1.1 0 5C-1.1 1.1 -1.1 1.1 -5 0C-1.1 -1.1 -1.1 -1.1 0 -5Z"/></g><g transform="translate(124 26) scale(1)"><path className="il-acc il-twinkle il-d2" d="M0 -5C1.1 -1.1 1.1 -1.1 5 0C1.1 1.1 1.1 1.1 0 5C-1.1 1.1 -1.1 1.1 -5 0C-1.1 -1.1 -1.1 -1.1 0 -5Z"/></g><path className="il-acc-s" d="M132 50h8M136 46v8"/>
        </>
      );
    case "search":
      return (
        <>
          <ellipse className="il-blob" cx="76" cy="66" rx="62" ry="42"/><rect className="il-paper" x="30" y="30" width="78" height="24" rx="8"/><circle className="il-soft" cx="43" cy="42" r="5.5"/><rect className="il-soft" x="54" y="39" width="38" height="6" rx="3"/><rect className="il-paper" x="38" y="62" width="78" height="24" rx="8"/><circle className="il-soft" cx="51" cy="74" r="5.5"/><rect className="il-soft" x="62" y="71" width="30" height="6" rx="3"/><g className="il-drift"><circle className="il-paper" cx="104" cy="60" r="21" strokeWidth="2.25"/><path className="il-acc-s" d="M93 53a13 13 0 0 1 9-7"/><path className="il-ink" strokeWidth="4.5" d="M120 76l13 13"/></g><g transform="translate(134 34) scale(1)"><path className="il-acc il-twinkle" d="M0 -5C1.1 -1.1 1.1 -1.1 5 0C1.1 1.1 1.1 1.1 0 5C-1.1 1.1 -1.1 1.1 -5 0C-1.1 -1.1 -1.1 -1.1 0 -5Z"/></g><g transform="translate(24 78) scale(0.7)"><path className="il-acc il-twinkle il-d3" d="M0 -5C1.1 -1.1 1.1 -1.1 5 0C1.1 1.1 1.1 1.1 0 5C-1.1 1.1 -1.1 1.1 -5 0C-1.1 -1.1 -1.1 -1.1 0 -5Z"/></g>
        </>
      );
    case "people":
      return (
        <>
          <ellipse className="il-blob" cx="80" cy="68" rx="64" ry="42"/><g transform="rotate(-9 50 70)"><rect className="il-paper" x="28" y="44" width="44" height="54" rx="9"/><circle className="il-soft" cx="50" cy="62" r="7.5"/><rect className="il-soft" x="39" y="77" width="22" height="5" rx="2.5"/></g><g transform="rotate(9 110 70)"><rect className="il-paper" x="88" y="44" width="44" height="54" rx="9"/><circle className="il-soft" cx="110" cy="62" r="7.5"/><rect className="il-soft" x="99" y="77" width="22" height="5" rx="2.5"/></g><rect className="il-paper" x="55" y="30" width="50" height="66" rx="10"/><circle className="il-tint" cx="80" cy="53" r="10"/><path className="il-ink" d="M64 80a16 13 0 0 1 32 0"/><rect className="il-soft" x="67" y="85" width="26" height="5" rx="2.5"/><g className="il-float"><circle className="il-acc il-pop" cx="112" cy="32" r="11"/><path className="il-on-acc" d="M107 32h10M112 27v10"/></g><g transform="translate(30 34) scale(0.8)"><path className="il-acc il-twinkle" d="M0 -5C1.1 -1.1 1.1 -1.1 5 0C1.1 1.1 1.1 1.1 0 5C-1.1 1.1 -1.1 1.1 -5 0C-1.1 -1.1 -1.1 -1.1 0 -5Z"/></g><g transform="translate(136 60) scale(0.6)"><path className="il-acc il-twinkle il-d2" d="M0 -5C1.1 -1.1 1.1 -1.1 5 0C1.1 1.1 1.1 1.1 0 5C-1.1 1.1 -1.1 1.1 -5 0C-1.1 -1.1 -1.1 -1.1 0 -5Z"/></g>
        </>
      );
    case "document":
      return (
        <>
          <ellipse className="il-blob" cx="80" cy="68" rx="62" ry="42"/><g transform="rotate(-7 78 62)"><rect className="il-paper" x="48" y="24" width="60" height="76" rx="8"/></g><path className="il-paper" d="M50 26h42l18 18v52a7 7 0 0 1-7 7H57a7 7 0 0 1-7-7Z"/><path className="il-ink" d="M92 26v11a7 7 0 0 0 7 7h11"/><rect className="il-soft" x="60" y="52" width="32" height="5" rx="2.5"/><rect className="il-soft" x="60" y="62" width="40" height="5" rx="2.5"/><rect className="il-soft" x="60" y="72" width="24" height="5" rx="2.5"/><path className="il-acc-s il-draw" pathLength="1" d="M60 92c5-9 8 6 13-2s6-6 10 0 7 2 12-3"/><g className="il-float"><path className="il-ink" strokeWidth="6" d="M126 58l-17 22"/><path className="il-acc-s" strokeWidth="3" d="M107.5 82.5l-3 4.5"/></g><g transform="translate(34 40) scale(0.8)"><path className="il-acc il-twinkle" d="M0 -5C1.1 -1.1 1.1 -1.1 5 0C1.1 1.1 1.1 1.1 0 5C-1.1 1.1 -1.1 1.1 -5 0C-1.1 -1.1 -1.1 -1.1 0 -5Z"/></g><g transform="translate(130 100) scale(0.6)"><path className="il-acc il-twinkle il-d2" d="M0 -5C1.1 -1.1 1.1 -1.1 5 0C1.1 1.1 1.1 1.1 0 5C-1.1 1.1 -1.1 1.1 -5 0C-1.1 -1.1 -1.1 -1.1 0 -5Z"/></g>
        </>
      );
    case "chart":
      return (
        <>
          <ellipse className="il-blob" cx="80" cy="66" rx="64" ry="42"/><rect className="il-paper" x="28" y="24" width="104" height="74" rx="10"/><path className="il-soft-s" d="M40 86h80"/><rect className="il-tint il-grow" stroke="none" x="44" y="64" width="13" height="22" rx="3.5"/><rect className="il-tint il-grow il-d1" stroke="none" x="63" y="52" width="13" height="34" rx="3.5"/><rect className="il-tint il-grow il-d2" stroke="none" x="82" y="58" width="13" height="28" rx="3.5"/><rect className="il-acc il-grow il-d3" x="101" y="40" width="13" height="46" rx="3.5"/><path className="il-ink il-draw" pathLength="1" d="M44 52l25-12 20 8 24-18"/><circle className="il-paper il-pop il-late" cx="113" cy="30" r="4"/><g transform="translate(136 16) scale(1)"><path className="il-acc il-twinkle" d="M0 -5C1.1 -1.1 1.1 -1.1 5 0C1.1 1.1 1.1 1.1 0 5C-1.1 1.1 -1.1 1.1 -5 0C-1.1 -1.1 -1.1 -1.1 0 -5Z"/></g><g transform="translate(22 44) scale(0.7)"><path className="il-acc il-twinkle il-d2" d="M0 -5C1.1 -1.1 1.1 -1.1 5 0C1.1 1.1 1.1 1.1 0 5C-1.1 1.1 -1.1 1.1 -5 0C-1.1 -1.1 -1.1 -1.1 0 -5Z"/></g>
        </>
      );
    case "plane":
      return (
        <>
          <ellipse className="il-blob" cx="80" cy="66" rx="64" ry="42"/><path className="il-soft-s" strokeDasharray="2 6" d="M22 92c22 8 34-26 58-18"/><g className="il-float"><path className="il-paper" d="M132 28L60 56l26 10Z"/><path className="il-tint" d="M132 28L86 66l10 28Z"/><path className="il-ink" d="M86 66l4 16 8-9"/></g><circle className="il-acc" cx="34" cy="40" r="3"/><circle className="il-soft" cx="46" cy="30" r="2"/><g transform="translate(120 84) scale(0.9)"><path className="il-acc il-twinkle" d="M0 -5C1.1 -1.1 1.1 -1.1 5 0C1.1 1.1 1.1 1.1 0 5C-1.1 1.1 -1.1 1.1 -5 0C-1.1 -1.1 -1.1 -1.1 0 -5Z"/></g><g transform="translate(24 62) scale(0.6)"><path className="il-acc il-twinkle il-d2" d="M0 -5C1.1 -1.1 1.1 -1.1 5 0C1.1 1.1 1.1 1.1 0 5C-1.1 1.1 -1.1 1.1 -5 0C-1.1 -1.1 -1.1 -1.1 0 -5Z"/></g>
        </>
      );
    case "shield":
      return (
        <>
          <ellipse className="il-blob" cx="80" cy="66" rx="60" ry="44"/><path className="il-paper" d="M80 20l34 12v28c0 21-15 35-34 42-19-7-34-21-34-42V32Z"/><path className="il-tint" stroke="none" d="M80 30l25 9v21c0 16-11 26-25 32-14-6-25-16-25-32V39Z"/><g className="il-pop"><rect className="il-acc" x="67" y="58" width="26" height="21" rx="5.5"/><path className="il-ink" d="M72 58v-6a8 8 0 0 1 16 0v6"/><circle fill="#fff" cx="80" cy="68.5" r="2.8"/></g><g transform="translate(128 34) scale(1)"><path className="il-acc il-twinkle" d="M0 -5C1.1 -1.1 1.1 -1.1 5 0C1.1 1.1 1.1 1.1 0 5C-1.1 1.1 -1.1 1.1 -5 0C-1.1 -1.1 -1.1 -1.1 0 -5Z"/></g><g transform="translate(30 44) scale(0.7)"><path className="il-acc il-twinkle il-d2" d="M0 -5C1.1 -1.1 1.1 -1.1 5 0C1.1 1.1 1.1 1.1 0 5C-1.1 1.1 -1.1 1.1 -5 0C-1.1 -1.1 -1.1 -1.1 0 -5Z"/></g>
        </>
      );
    case "spark":
      return (
        <>
          <ellipse className="il-ai-blob" cx="80" cy="66" rx="62" ry="42"/><path className="il-paper" d="M30 42a11 11 0 0 1 11-11h56a11 11 0 0 1 11 11v30a11 11 0 0 1-11 11H58l-14 12v-12h-3a11 11 0 0 1-11-11Z"/><rect className="il-soft" x="44" y="46" width="44" height="6" rx="3"/><rect className="il-soft" x="44" y="58" width="30" height="6" rx="3"/><g className="il-float"><g transform="translate(116 46) scale(3.4)"><path className="il-ai il-pop" d="M0 -5C1.1 -1.1 1.1 -1.1 5 0C1.1 1.1 1.1 1.1 0 5C-1.1 1.1 -1.1 1.1 -5 0C-1.1 -1.1 -1.1 -1.1 0 -5Z"/></g></g><g transform="translate(138 76) scale(1.1)"><path className="il-ai il-twinkle" d="M0 -5C1.1 -1.1 1.1 -1.1 5 0C1.1 1.1 1.1 1.1 0 5C-1.1 1.1 -1.1 1.1 -5 0C-1.1 -1.1 -1.1 -1.1 0 -5Z"/></g><g transform="translate(98 22) scale(0.8)"><path className="il-ai il-twinkle il-d2" d="M0 -5C1.1 -1.1 1.1 -1.1 5 0C1.1 1.1 1.1 1.1 0 5C-1.1 1.1 -1.1 1.1 -5 0C-1.1 -1.1 -1.1 -1.1 0 -5Z"/></g><g transform="translate(24 30) scale(0.6)"><path className="il-ai il-twinkle il-d3" d="M0 -5C1.1 -1.1 1.1 -1.1 5 0C1.1 1.1 1.1 1.1 0 5C-1.1 1.1 -1.1 1.1 -5 0C-1.1 -1.1 -1.1 -1.1 0 -5Z"/></g>
        </>
      );
    case "error":
      return (
        <>
          <ellipse className="il-blob" cx="80" cy="68" rx="62" ry="42"/><path className="il-paper" d="M46 88a18 18 0 0 1 2-36 26 26 0 0 1 50-6 21 21 0 0 1 16 42Z"/><g className="il-float"><path className="il-acc il-pop" d="M80 50l17 30a3 3 0 0 1-2.6 4.5H65.6a3 3 0 0 1-2.6-4.5Z"/><path className="il-on-acc" d="M80 62v9"/><circle fill="#fff" cx="80" cy="77.5" r="1.8"/></g><path className="il-soft-s" strokeDasharray="2 6" d="M40 104h80"/><g transform="translate(130 30) scale(1)"><path className="il-acc il-twinkle" d="M0 -5C1.1 -1.1 1.1 -1.1 5 0C1.1 1.1 1.1 1.1 0 5C-1.1 1.1 -1.1 1.1 -5 0C-1.1 -1.1 -1.1 -1.1 0 -5Z"/></g><g transform="translate(28 40) scale(0.7)"><path className="il-acc il-twinkle il-d2" d="M0 -5C1.1 -1.1 1.1 -1.1 5 0C1.1 1.1 1.1 1.1 0 5C-1.1 1.1 -1.1 1.1 -5 0C-1.1 -1.1 -1.1 -1.1 0 -5Z"/></g>
        </>
      );
  }
}

export function Illustration({ name, size = 160, className }: { name: IllustrationName; size?: number; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 160 120" width={size} height={(size * 3) / 4} className={cn("illustration", className)}>
      {art(name)}
    </svg>
  );
}
