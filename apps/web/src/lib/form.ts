/** Reading form fields the way people type them in Iran: Persian digits, separators, spaces. */

/** Text field: trimmed, empty → undefined. */
export function text(form: FormData, name: string): string | undefined {
  const value = form.get(name);
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed === "" ? undefined : trimmed;
}

/** Checkbox / switch: "on" (or "true") → true. */
export function flag(form: FormData, name: string): boolean {
  const value = form.get(name);
  return value === "on" || value === "true";
}

/** Persian and Arabic digits → Latin; thousands separators and spaces removed. */
export function latin(raw: string): string {
  return raw
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[,٬\s]/g, "");
}

/** Integer field (Persian digits and separators accepted). */
export function int(form: FormData, name: string): number | undefined {
  const raw = text(form, name);
  if (raw === undefined) return undefined;
  const value = Number(latin(raw));
  return Number.isFinite(value) ? Math.trunc(value) : undefined;
}

export function list(form: FormData, name: string): string[] {
  return form.getAll(name).filter((v): v is string => typeof v === "string" && v !== "");
}

/** An identifier that goes into an API path: letters, digits, `_` and `-` only, never a slash or a dot. */
export function safeId(value: string, name: string): string {
  if (!/^[A-Za-z0-9_-]{1,80}$/.test(value)) throw new Error(`Invalid ${name}`);
  return value;
}

export const pathId = (form: FormData, name: string): string => safeId(text(form, name) ?? "", name);
