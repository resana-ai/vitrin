import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { SignInNotice } from "./sign-in-notice";

it("tells somebody that signing in did not work, and nobody else", async () => {
  const { rerender, container } = render(await SignInNotice({ searchParams: Promise.resolve({ auth: "failed" }), fa: true }));
  expect(screen.getByText("ورود انجام نشد")).toBeVisible();
  rerender(await SignInNotice({ searchParams: Promise.resolve({ auth: "failed" }), fa: false }));
  expect(screen.getByText("Signing in did not work")).toBeVisible();
  rerender(<>{await SignInNotice({ searchParams: Promise.resolve({}), fa: true })}</>);
  expect(container).toBeEmptyDOMElement();
});
