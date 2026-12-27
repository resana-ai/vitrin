import { readFileSync } from "node:fs";
import path from "node:path";

/** Compares what a form sends with the API's own description, so a test cannot agree with a wrong address or field. */

interface Schema {
  $ref?: string;
  type?: string;
  anyOf?: Schema[];
  allOf?: Schema[];
  enum?: unknown[];
  const?: unknown;
  properties?: Record<string, Schema>;
  required?: string[];
  items?: Schema;
  minLength?: number;
  maxLength?: number;
  minimum?: number;
  maximum?: number;
}
interface Operation {
  requestBody?: { content: Record<string, { schema: Schema }> };
}
const api = JSON.parse(readFileSync(path.resolve(import.meta.dirname, "../../../api/openapi.json"), "utf8")) as {
  paths: Record<string, Record<string, Operation>>;
  components: { schemas: Record<string, Schema> };
};

function wrong(schema: Schema, value: unknown, at: string): string[] {
  if (schema.$ref) return wrong(api.components.schemas[schema.$ref.split("/").pop() ?? ""] ?? {}, value, at);
  if (schema.allOf) return schema.allOf.flatMap((part) => wrong(part, value, at));
  if (schema.anyOf) {
    const tried = schema.anyOf.map((one) => wrong(one, value, at));
    return tried.some((faults) => !faults.length) ? [] : (tried[0] ?? []);
  }
  if (schema.enum && !schema.enum.includes(value)) return [`${at}: ${String(value)} is not one of ${schema.enum.join(", ")}`];
  if (schema.const !== undefined && schema.const !== value) return [`${at}: is not ${String(schema.const)}`];
  const kind = value === null ? "null" : Array.isArray(value) ? "array" : Number.isInteger(value) ? "integer" : typeof value;
  if (schema.type && schema.type !== kind && !(schema.type === "number" && kind === "integer")) return [`${at}: ${kind} instead of ${schema.type}`];
  if (typeof value === "string" && (value.length < (schema.minLength ?? 0) || value.length > (schema.maxLength ?? Infinity))) return [`${at}: wrong length`];
  if (typeof value === "number" && (value < (schema.minimum ?? -Infinity) || value > (schema.maximum ?? Infinity))) return [`${at}: out of range`];
  if (Array.isArray(value)) return value.flatMap((item, i) => wrong(schema.items ?? {}, item, `${at}.${i}`));
  if (kind === "object" && schema.properties) {
    const given = value as Record<string, unknown>;
    return [
      ...(schema.required ?? []).filter((name) => given[name] === undefined).map((name) => `${at}.${name}: missing`),
      ...Object.entries(given).flatMap(([name, one]) => {
        const known = schema.properties?.[name];
        return known ? wrong(known, one, `${at}.${name}`) : [`${at}.${name}: the API does not know it`];
      }),
    ];
  }
  return [];
}

/** Every difference between a request and the API; an empty list when the API takes it. */
export function differences(method: string, address: string, body?: unknown): string[] {
  const parts = address.split("/");
  const fits = Object.keys(api.paths).filter((route) => {
    const own = route.split("/");
    return own.length === parts.length && own.every((part, i) => part === parts[i] || (/^\{.*\}$/.test(part) && parts[i] !== ""));
  });
  // a fixed part is nearer than a place for an id
  const route = fits.sort((a, b) => a.split("{").length - b.split("{").length).find((one) => api.paths[one]?.[method.toLowerCase()]);
  const operation = route && api.paths[route]?.[method.toLowerCase()];
  if (!operation) return [`${method} ${address}: there is no such route`];
  const schema = operation.requestBody?.content["application/json"]?.schema;
  if (!schema) return body === undefined ? [] : [`${method} ${address}: takes no body`];
  return wrong(schema, body, "body");
}
