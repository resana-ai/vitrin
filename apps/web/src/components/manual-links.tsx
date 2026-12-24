import { ArrowUpRight, BookOpenText, Bot, Boxes, Cable, ChevronDown, Container, FileText, Settings2, Workflow } from "lucide-react";

import { chapters } from "./feature-chapters";
import styles from "./manual-links.module.css";

export function ManualLinks({ fa }: { fa: boolean }) {
  const lang = fa ? "fa" : "en";
  const base = "/reference/guide.html?lang=" + lang + "#";
  const topics = [
    ["ai", Bot, "AI assistant", "دستیار هوشمند"],
    ["tools", Workflow, "Agent tools", "ابزارهای دستیار"],
    ["connections", Cable, "Connections", "اتصال‌ها"],
    ["docker", Container, "Docker", "داکر"],
    ["kubernetes", Boxes, "Kubernetes", "کوبرنتیز"],
    ["ansible", Settings2, "Ansible", "انسیبل"],
  ] as const;

  return (
    <div className={styles.manual} data-product-manual="">
      <div className={styles.title}>
        <BookOpenText size={19} aria-hidden />
        <strong>{fa ? "راهنمای امکانات" : "Feature guides"}</strong>
        <a href={base + "features"}>
          {fa ? "همهٔ راهنماها" : "All guides"}
          <ArrowUpRight size={16} aria-hidden />
        </a>
      </div>
      <div className={styles.topics}>
        {topics.map(([id, Icon, en, persian]) => (
          <a key={id} href={base + id}>
            <Icon size={18} aria-hidden />
            {fa ? persian : en}
          </a>
        ))}
      </div>
      <details>
        <summary>
          <FileText aria-hidden size={17} />
          {fa ? "راهنمای گام‌به‌گام هر قابلیت" : "Step-by-step instructions"}
          <span>{chapters.length.toLocaleString(lang)}</span>
          <ChevronDown size={16} aria-hidden />
        </summary>
        <div className={styles.links}>
          {chapters.map((chapter) => (
            <a key={chapter.id} href={base + "guide/" + encodeURIComponent(chapter.id)}>
              <FileText size={17} aria-hidden />
              {chapter[lang]}
            </a>
          ))}
        </div>
      </details>
    </div>
  );
}
