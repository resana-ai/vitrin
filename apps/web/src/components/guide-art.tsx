"use client";

import { productGuide } from "@resana/ui/iso/devices";
import { IsoPicture } from "@resana/ui/iso/picture";
import { ArrowUpRight } from "lucide-react";
import { useState } from "react";
import styles from "./guide-art.module.css";

const stations = [
  ["handbook", "Feature guides", "راهنمای امکانات"],
  ["workflows", "AI workflows", "کارهای دستیار"],
  ["api", "API reference", "راهنمای API"],
] as const;
const scene = productGuide("vitrin");

/** The ways into the handbook. A device in the picture opens the same page as its line in the list. */
export default function GuideArt({ locale }: { locale: string }) {
  const fa = locale === "fa";
  const [active, setActive] = useState<string | null>(null);
  const route = (section: string) => `/reference/index.html?lang=${fa ? "fa" : "en"}&section=${section}`;
  const show = (id: string) => ({ onPointerEnter: () => setActive(id), onPointerLeave: () => setActive(null) });

  return (
    <section className={styles.hub} id="resource-map" dir={fa ? "rtl" : "ltr"} aria-labelledby="resource-map-title">
      <div className={styles.copy}>
        <h2 id="resource-map-title">{fa ? "راهنمای محصول" : "Product resources"}</h2>
        <ol>
          {stations.map(([id, en, persian], i) => (
            <li key={id}>
              <a href={route(id)} data-active={active === id || undefined} {...show(id)} onFocus={() => setActive(id)} onBlur={() => setActive(null)}>
                <span aria-hidden="true">{(i + 1).toLocaleString(fa ? "fa" : "en")}</span>
                {fa ? persian : en}
                <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            </li>
          ))}
        </ol>
      </div>
      <IsoPicture
        scene={scene}
        active={active}
        className={styles.scene}
        onHover={(id) => setActive(stations.some(([name]) => name === id) ? id : null)}
        onPress={(id) => {
          if (stations.some(([name]) => name === id)) window.location.assign(route(id));
        }}
      >
        {stations.map(([id, en, persian], i) => (
          <a
            key={id}
            href={route(id)}
            className="iso-pin"
            data-pin={id}
            data-near={active === id || undefined}
            aria-label={`${(i + 1).toLocaleString(fa ? "fa" : "en")} · ${fa ? persian : en}`}
            title={fa ? persian : en}
            onFocus={() => setActive(id)}
            onBlur={() => setActive(null)}
            {...show(id)}
          >
            {(i + 1).toLocaleString(fa ? "fa" : "en")}
          </a>
        ))}
      </IsoPicture>
    </section>
  );
}
