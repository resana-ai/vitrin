import { Button } from "@resana/ui/button";
import { Card } from "@resana/ui/card";
import { getLocale, getTranslations } from "next-intl/server";
import { call } from "@/lib/api/raw";
import { formatter } from "@/lib/format";
import type { Task } from "@/lib/types";
import { AppLink } from "./app-link";
import { Status } from "./status";
import { Signed } from "@/components/signs";

/** Work the assistant has not finished, or a draft nobody has kept yet, so that a closed page is found again. */
export async function Working({ kinds }: { kinds: Task["kind"][] }) {
  const t = await getTranslations("working");
  const f = formatter(await getLocale());
  const { data } = await call<Task[]>("GET", "/v1/ai/tasks");
  const open = Array.isArray(data) ? data.filter((task) => kinds.includes(task.kind) && (task.status !== "done" || task.kind === "story")).slice(0, 3) : [];
  if (!open.length) return null;
  return (
    <Card className="mb-5">
      <ul className="divide-y divide-line">
        {open.map((task) => (
          <li key={task.id} className="flex flex-wrap items-center gap-3 px-5 py-3 sm:px-6">
            <span className="min-w-0 flex-1 basis-52">
              <span className="block font-medium">{t(`kinds.${task.kind}`)}</span>
              <span className="text-sm text-muted">{f.dateTime(task.created_at)}</span>
            </span>
            <Status value={task.status} />
            <Button asChild size="sm" variant="outline">
              <AppLink href={`/working/${task.id}`}>
                <Signed>{t("open")}</Signed>
              </AppLink>
            </Button>
          </li>
        ))}
      </ul>
    </Card>
  );
}
