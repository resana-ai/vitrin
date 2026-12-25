import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { LocaleSwitcher } from "../locale-switcher";
import { UIProvider } from "../provider";

afterEach(() => {
  cleanup();
  history.replaceState(null, "", "/");
});

describe("LocaleSwitcher when a new document arrives", () => {
  for (const locale of ["fa", "en"] as const) {
    it(`opens on the first enabled keypress from ${locale} and preserves the current view`, async () => {
      const target = locale === "fa" ? "/en/docs" : "/docs";
      const source = locale === "fa" ? "/docs" : "/en/docs";
      history.replaceState(null, "", source + "?mode=outline#details");
      const view = (
        <UIProvider locale={locale}>
          <LocaleSwitcher options={[{ locale: "fa", href: "/docs" }, { locale: "en", href: "/en/docs" }]} />
        </UIProvider>
      );
      const html = renderToString(view);
      expect(html).toMatch(/<button[^>]*disabled=""/);
      expect(html).toContain("<noscript>");
      expect(html).toContain(`href="${target}"`);
      const mount = document.createElement("div");
      mount.innerHTML = html;
      document.body.appendChild(mount);
      render(view, { container: mount, hydrate: true });
      const trigger = screen.getByRole("button");
      expect(trigger).toBeEnabled();
      trigger.focus();
      const user = userEvent.setup();
      await user.keyboard("{Enter}");
      const item = await screen.findByRole("menuitem", { name: locale === "fa" ? "English" : "فارسی" });
      expect(item).toHaveAttribute("href", target + "?mode=outline#details");
      await user.keyboard("{Escape}");
      expect(trigger).toHaveFocus();
    });
  }

  it("does not turn an external destination into a no-script link", () => {
    const html = renderToString(<LocaleSwitcher options={[{ locale: "en", href: "//other.example/docs" }]} />);
    expect(html).not.toContain("<noscript>");
  });
});
