import "server-only";
import { call } from "./api/raw";
import { unwrap } from "./api/server";
import type { Resume } from "./types";

/** Listed in a field to choose from. With more, the field searches in the database while the person types. */
export const LISTED = 100;

export interface Choice {
  value: string;
  label: string;
}

export interface Choices {
  options: Choice[];
  /** How many there are over all, listed or not. */
  total: number;
}

const listed = (query: Record<string, string | string[] | number | undefined>) => call<Resume[]>("GET", "/v1/resumes", { query });
const choice = (resume: Resume): Choice => ({ value: resume.id, label: resume.title });

/** The newest résumés to choose from; `chosen` is among them even when it is an old one. */
export async function resumeChoices({ kind, chosen, q }: { kind?: "master"; chosen?: string | null; q?: string } = {}): Promise<Choices> {
  const answer = await listed({ limit: LISTED, kind, q });
  const rows = unwrap(answer);
  const total = Number(answer.response.headers.get("x-total-count") ?? rows.length);
  const missing = chosen && total > rows.length && !rows.some((row) => row.id === chosen);
  // an address can carry anything as the chosen one: what is no résumé of the person is left out
  const old = missing ? ((await listed({ ids: [chosen], kind })).data ?? []) : [];
  return { options: [...old, ...rows].map(choice), total };
}

/** The titles of the résumés a list speaks of. Deleted ones have none. */
export async function resumeTitles(ids: string[]): Promise<Map<string, string>> {
  const wanted = [...new Set(ids)];
  const parts = Array.from({ length: Math.ceil(wanted.length / LISTED) }, (_, i) => wanted.slice(i * LISTED, (i + 1) * LISTED));
  const rows = await Promise.all(parts.map(async (part) => unwrap(await listed({ ids: part, limit: LISTED }))));
  return new Map(rows.flat().map((row) => [row.id, row.title]));
}
