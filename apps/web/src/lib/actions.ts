import "server-only";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import type { ActionResult } from "./action-result";
import { isProblem } from "./api/client";
import type { ApiResult } from "./api/server";

export { flag, int, list, pathId, text } from "./form";

const words = (value: unknown) => (Array.isArray(value) ? value.slice(0, 5).map((word) => `«${word}»`).join(" ") : "");

/**
 * Turn an API answer into an {@link ActionResult}: success refreshes the page's server data,
 * a problem keeps its localized title and per-field messages for the form.
 */
export async function settle<T>(result: ApiResult<T>, message?: string): Promise<ActionResult<T>> {
  const { data, error, response } = result;
  // a share link that wants its password again is not a missing sign-in
  if (response.status === 401 && !(isProblem(error) && error.code === "PASSWORD_NEEDED")) redirect("/api/auth/login");
  if (response.ok) {
    refresh();
    return { ok: true, data, message };
  }
  const t = await getTranslations("errors");
  const problem = isProblem(error) ? error : undefined;
  const fields: Record<string, string> = {};
  const issues: unknown[] = Array.isArray(problem?.invalid_params) ? problem.invalid_params : [];
  for (const issue of issues) {
    if (!issue || typeof issue !== "object" || !("name" in issue) || typeof issue.name !== "string") continue;
    // "body.rules.0.start_time_local" belongs to the last named part
    const name = issue.name.split(".").findLast((part) => part !== "body" && !/^\d+$/.test(part));
    if (name) fields[name] = t("invalidField");
  }
  const code = typeof problem?.code === "string" ? problem.code : undefined;
  const values = { limit: typeof problem?.limit === "number" ? problem.limit : 0, words: words(problem?.unsupported) };
  const known = code && t.has(`codes.${code}`) ? t(`codes.${code}`, values) : undefined;
  return {
    ok: false,
    error: {
      status: response.status,
      title: known ?? (response.status === 422 ? t("invalid") : t("genericTitle")),
      detail: known || response.status === 422 ? undefined : t("genericBody"),
      code,
      fields: Object.keys(fields).length ? fields : undefined,
    },
  };
}
