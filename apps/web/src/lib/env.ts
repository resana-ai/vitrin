import "server-only";
import { z } from "zod";

/** Server-side configuration, validated once. Values come from the Helm ConfigMap / ExternalSecret. */

const schema = z.object({
  /** Where this server reaches vitrin-api inside the cluster or the compose network. */
  API_INTERNAL_URL: z.url().default("http://localhost:9320"),
  /** This app's public address (the OIDC redirect and cookie security follow it). */
  APP_URL: z.url().default("http://localhost:3320"),
  /** Resana Core's issuer: sign-in discovery and token verification. */
  OIDC_ISSUER: z.url().default("http://localhost:8080"),
  /** Issuer as the browser sees it, when it differs from the in-cluster address (local compose). */
  OIDC_PUBLIC_ISSUER: z.url().optional(),
  /** The public PKCE client this app is registered as in Core. */
  OIDC_CLIENT_ID: z.string().default("vitrin-web"),
  /** Only for a confidential client; the registered clients are public. */
  OIDC_CLIENT_SECRET: z.string().optional(),
  /** Scopes the sign-in asks Core for. Core gives the staff scopes (vitrin.ops:*) to staff alone. */
  OIDC_SCOPES: z.string().default(
    "openid profile email offline_access core.me:read vitrin.resumes:read vitrin.resumes:write vitrin.facts:read vitrin.facts:write vitrin.imports:write vitrin.exports:write vitrin.letters:write vitrin.pages:read vitrin.pages:write vitrin.shares:write vitrin.ops:read vitrin.ops:write core.ai:use core.agents:write core.approvals:write",
  ),
  /** Signs the short-lived cookies of a login in flight; at least 32 characters, from Vault. */
  SESSION_SECRET: z.string().min(32).default("dev-only-session-secret-change-me-000000"),
});

export type Env = z.infer<typeof schema>;

let cached: Env | undefined;

export function env(): Env {
  cached ??= schema.parse(process.env);
  return cached;
}
