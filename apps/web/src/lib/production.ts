/** The names of settings that are missing, local or shipped as an example; empty outside production. */
export function unfit(env: Record<string, string | undefined>): string[] {
  if (env.ENVIRONMENT !== "production") return [];
  const secret = env.SESSION_SECRET ?? "";
  // the browser is sent to the public address of Core; the one used inside the cluster may be plain http
  const issuer = env.OIDC_PUBLIC_ISSUER || env.OIDC_ISSUER;
  return [
    ...(env.APP_URL?.startsWith("https://") ? [] : ["APP_URL"]),
    ...(env.OIDC_ISSUER ? [] : ["OIDC_ISSUER"]),
    ...(issuer?.startsWith("https://") ? [] : ["OIDC_PUBLIC_ISSUER"]),
    ...(env.API_INTERNAL_URL ? [] : ["API_INTERNAL_URL"]),
    ...(secret.length < 32 || secret.startsWith("dev-only") ? ["SESSION_SECRET"] : []),
  ];
}
