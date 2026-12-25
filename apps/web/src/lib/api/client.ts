import "server-only";
import { cookies } from "next/headers";
import { getLocale } from "next-intl/server";
import createClient from "openapi-fetch";
import { ORG_COOKIE, SESSION_COOKIE } from "../constants";
import { env } from "../env";
import type { paths } from "./schema";

/**
 * Typed client for this product's API, generated from its OpenAPI (handbook §6.1, §7.7).
 * Runs on the server only: the access token stays in an httpOnly cookie and never reaches JS.
 */
export async function api() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  const org = jar.get(ORG_COOKIE)?.value;
  const headers: Record<string, string> = { "Accept-Language": await getLocale() };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (org) headers["X-Resana-Org"] = org;
  return createClient<paths>({ baseUrl: env().API_INTERNAL_URL, headers });
}

/** RFC 9457 problem body returned by the API on errors. */
export interface Problem {
  type: string;
  title: string;
  status: number;
  detail?: string | null;
  code: string;
  trace_id?: string;
  [extra: string]: unknown;
}

export function isProblem(value: unknown): value is Problem {
  return typeof value === "object" && value !== null && "type" in value && "status" in value;
}
