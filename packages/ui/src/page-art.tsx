import type { ReactNode } from "react";
import { DeviceArt } from "./iso/device-art";
import type { Device } from "./iso/devices";
import { wordsOf } from "./section-title";
import { topicDevice } from "./topics";

/** The small device beside a page's title: what the page names, or what its words are about. Otherwise `otherwise` stands there. */
export function PageArt({ title, description, device, otherwise }: { title: ReactNode; description?: ReactNode; device?: Device | false; otherwise?: ReactNode }) {
  const chosen = device ?? topicDevice(wordsOf(title)) ?? topicDevice(wordsOf(description));
  return chosen ? <DeviceArt device={chosen} className="device-art-page" /> : otherwise;
}

/** A title of a page without the workspace frame (a link from a message, a public page): the words, and a small device that also stands on phones. */
export function PageTitle({ children, className = "", device, center }: { children: ReactNode; className?: string; device?: Device | false; center?: boolean }) {
  const chosen = device ?? topicDevice(wordsOf(children)) ?? "review";
  return (
    <div className={`page-title ${className}`} data-center={center || undefined}>
      <h1>{children}</h1>
      {chosen ? <DeviceArt device={chosen} className="device-art-title" /> : null}
    </div>
  );
}
