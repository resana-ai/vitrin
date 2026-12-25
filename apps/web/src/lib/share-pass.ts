import "server-only";
import { createHash } from "node:crypto";
import { cookies } from "next/headers";

/** What may stand in the address of a share link: the secret itself, or a name the person chose. */
export const isShareToken = (token: string) => /^[A-Za-z0-9_-]{4,100}$/.test(token);

/** One cookie for each link, named by a fingerprint so that the address itself is in no cookie name. */
export const passCookie = (token: string) => `vitrin_share_${createHash("sha256").update(token).digest("hex").slice(0, 16)}`;

/** The proof that this browser gave the password of a link, for the API. */
export async function sharePass(token: string): Promise<Record<string, string>> {
  const pass = (await cookies()).get(passCookie(token))?.value;
  return pass ? { "X-Share-Pass": pass } : {};
}
