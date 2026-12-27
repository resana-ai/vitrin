import { expect, it } from "vitest";
import { signInHref, signInLocale } from "./sign-in-link";

it.each(["en", "fa"])("keeps %s on both sides of sign-in", (locale) => {
  const prefix = locale === "en" ? "/en" : "";
  for (const destination of [undefined, "/resumes"]) {
    const link = new URL(signInHref(locale, destination), "https://product.example");
    expect(link.pathname).toBe("/api/auth/login");
    const returnTo = prefix + (destination ?? "/resumes");
    expect([...link.searchParams]).toEqual([["returnTo", returnTo]]);
    expect(signInLocale(returnTo)).toBe(locale);
  }
});

it("reads the UI language from the locale segment alone", () => {
  expect(signInLocale("/entities?next=/en")).toBe("fa");
  expect(signInLocale("/en?next=/fa")).toBe("en");
});
