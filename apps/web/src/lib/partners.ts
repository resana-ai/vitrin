import "server-only";
import { call } from "./api/raw";
import type { Partners } from "./types";

/** The other products that can be opened from here. Empty when Core does not answer: the links are then not shown. */
export async function getPartners(): Promise<Partners> {
  return (await call<Partners>("GET", "/v1/partners")).data ?? {};
}
