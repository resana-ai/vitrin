import { type BrandId, PRODUCTS } from "@resana/ui/brand";

/** httpOnly cookie with the access token from "Sign in with Resana" (never readable by JS). */
export const SESSION_COOKIE = "vitrin_session";
/** The active organisation, sent to the API as X-Resana-Org. */
export const ORG_COOKIE = "vitrin_org";
/** Short-lived state of an OIDC login in flight (state, PKCE verifier, return path), signed. */
export const OIDC_COOKIE = "vitrin_oidc";

/** Refresh token of the sign-in (httpOnly, only sent to /api/auth): when the 15-minute access token is gone the panel renews it quietly. */
export const REFRESH_COOKIE = "vitrin_refresh";
/** Prevent a second rotation when the session was just renewed. */
export const RENEWED_COOKIE = "vitrin_renewed";

export const PRODUCT = "vitrin" as const;

/** The product's brand art id; the unrendered template falls back to the Resana mark. */
const KNOWN: readonly string[] = PRODUCTS.map((p) => p.id);
export const BRAND_ID = (KNOWN.includes(PRODUCT) ? PRODUCT : "resana") as BrandId;
