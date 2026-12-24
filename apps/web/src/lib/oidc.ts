import "server-only";
import { env } from "./env";

/** "Sign in with Resana": OIDC Authorization Code + PKCE, run entirely on the server (BFF). */

interface Discovery {
  authorization_endpoint: string;
  token_endpoint: string;
  end_session_endpoint?: string;
}

let discovery: Promise<Discovery> | undefined;

export function discover(): Promise<Discovery> {
  discovery ??= fetch(`${env().OIDC_ISSUER}/.well-known/openid-configuration`, {
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  })
    .then(async (response) => {
      if (!response.ok) throw new Error(`OIDC discovery failed: ${response.status}`);
      return (await response.json()) as Discovery;
    })
    .catch((error: unknown) => {
      discovery = undefined; // a failed answer is not kept: the next person asks Core again
      throw error;
    });
  return discovery;
}

/** Rewrite an endpoint from the in-cluster issuer origin to the browser-facing one (local compose). */
export function publicUrl(url: string): string {
  const { OIDC_ISSUER, OIDC_PUBLIC_ISSUER } = env();
  if (!OIDC_PUBLIC_ISSUER) return url;
  const internal = new URL(OIDC_ISSUER);
  const external = new URL(OIDC_PUBLIC_ISSUER);
  const target = new URL(url);
  if (target.origin !== internal.origin) return url;
  return `${external.origin}${target.pathname}${target.search}`;
}

const encoder = new TextEncoder();

function base64url(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString("base64url");
}

export function randomToken(bytes = 32): string {
  return base64url(crypto.getRandomValues(new Uint8Array(bytes)));
}

export async function pkceChallenge(verifier: string): Promise<string> {
  return base64url(new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(verifier))));
}

async function hmacKey(): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(env().SESSION_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

/** Signs a small JSON value for a cookie: `<payload>.<signature>` (both base64url). */
export async function seal(value: unknown): Promise<string> {
  const payload = base64url(encoder.encode(JSON.stringify(value)));
  const signature = new Uint8Array(await crypto.subtle.sign("HMAC", await hmacKey(), encoder.encode(payload)));
  return `${payload}.${base64url(signature)}`;
}

export async function unseal<T>(sealed: string | undefined): Promise<T | null> {
  if (!sealed) return null;
  const [payload, signature] = sealed.split(".");
  if (!payload || !signature) return null;
  const ok = await crypto.subtle.verify(
    "HMAC",
    await hmacKey(),
    Buffer.from(signature, "base64url"),
    encoder.encode(payload),
  );
  return ok ? (JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as T) : null;
}

/** Only same-origin relative paths may be used as post-login destinations (no open redirects). */
export function safeReturnTo(value: string | null | undefined): string {
  // The URL parser drops tabs and newlines and reads a backslash as "/", so it decides what stays on this site.
  const own = "http://own.invalid";
  if (!value?.startsWith("/") || !URL.canParse(value, own) || new URL(value, own).origin !== own) return "/resumes";
  return value;
}

/** Where somebody lands when signing in did not work: the home page of their language, which says so. */
export function signInFailed(returnTo = "/"): URL {
  return new URL(`${/^\/en(\/|\?|$)/.test(returnTo) ? "/en" : "/"}?auth=failed`, env().APP_URL);
}
