/** Only product routes chosen by the app belong in the local sign-in handoff. */
export function signInHref(locale: string, destination = "/resumes") {
  const returnTo = (locale === "en" ? "/en" : "") + destination;
  return "/api/auth/login?" + new URLSearchParams({ returnTo });
}

/** Core accepts the locale separately. Only the product retains the destination. */
export function signInLocale(returnTo: string) {
  return /^\/en(?:[/?#]|$)/.test(returnTo) ? "en" : "fa";
}
