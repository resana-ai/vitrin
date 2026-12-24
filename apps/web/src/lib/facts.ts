import type { Fact } from "./types";
import { said } from "./resume";

/** What the form asks for each kind of fact, in the order it is shown. */
export const FACT_FIELDS = {
  employment: ["title", "company", "start_date", "end_date", "description"],
  education: ["degree", "institution", "field_of_study", "start_date", "end_date"],
  project: ["name", "description"],
  skill: ["name"],
  metric: ["text"],
  certificate: ["name", "issuer"],
  language: ["name"],
  award: ["name", "issuer"],
} as const;

export type FactType = keyof typeof FACT_FIELDS;
export const FACT_TYPES = Object.keys(FACT_FIELDS) as FactType[];
export const factFields = (type: string): readonly string[] => FACT_FIELDS[type as FactType] ?? ["name"];

const value = (fact: Pick<Fact, "payload">, key: string) => said(fact.payload[key], "fa").trim();

/** One line that names a fact: "مهندس نرم‌افزار، پرداخت نمونه". */
export function factTitle(fact: Pick<Fact, "type" | "payload">, comma = "، "): string {
  const named = ["title", "degree", "field_of_study", "name", "value", "text", "company", "institution", "issuer"].map((key) => value(fact, key));
  return [...new Set(named.filter(Boolean))].slice(0, 3).join(comma);
}

/** What stands under it: the description and the lines of a job. */
export function factNote(fact: Pick<Fact, "payload">): string {
  const lines = Array.isArray(fact.payload.highlights) ? fact.payload.highlights.map((line) => said(line, "fa")) : [];
  return [value(fact, "description"), ...lines].filter(Boolean).join(" ");
}

export const factDates = (fact: Pick<Fact, "payload">) => [value(fact, "start_date"), value(fact, "end_date")] as const;
