import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import { UIProvider } from "../provider";
import { ThemeToggle } from "../theme";

function setup() {
  render(
    <UIProvider locale="en">
      <ThemeToggle initial="dark" />
      <details>
        <summary>Onboarding</summary>
        <a href="/en/docs">Product guide</a>
      </details>
    </UIProvider>,
  );
  return screen.getByRole("button", { name: "Theme" });
}

it("keeps focus on the disclosure opened while the theme menu is closing", async () => {
  const toggle = setup();
  const summary = screen.getByText("Onboarding");
  await userEvent.click(toggle);
  fireEvent.click(await screen.findByRole("menuitemradio", { name: "Light" }));
  summary.focus();
  fireEvent.click(summary);
  // The menu restores focus in a later task after it unmounts.
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  expect(document.documentElement.dataset.theme).toBe("light");
  expect(screen.queryByRole("menu")).toBeNull();
  expect(summary).toHaveFocus();
  expect(screen.getByRole("link", { name: "Product guide" })).toBeVisible();
});

it("returns focus to the trigger on Escape and on keyboard selection", async () => {
  const user = userEvent.setup();
  const toggle = setup();
  toggle.focus();
  await user.keyboard("{Enter}");
  expect(await screen.findByRole("menuitemradio", { name: "Light" })).toBeVisible();
  await user.keyboard("{Escape}");
  await waitFor(() => expect(toggle).toHaveFocus());
  await user.keyboard("{Enter}");
  await waitFor(() => expect(screen.getByRole("menuitemradio", { name: "Light" })).toHaveFocus());
  await user.keyboard("{Enter}");
  await waitFor(() => expect(toggle).toHaveFocus());
  expect(document.documentElement.dataset.theme).toBe("light");
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.cookie = "resana_theme=; path=/; max-age=0";
  delete document.documentElement.dataset.theme;
});

it.each([
  ["light", "dark", "Light"],
  ["dark", "light", "Dark"],
  ["system", "light", "System"],
  ["unknown", "light", "Light"],
  ["", "dark", "Dark"],
] as const)("reads preference %s over initial %s", async (cookie, initial, expected) => {
  if (cookie) document.cookie = "resana_theme=" + cookie + "; path=/";
  render(
    <UIProvider locale="en">
      <ThemeToggle initial={initial} />
    </UIProvider>,
  );
  await userEvent.click(screen.getByRole("button", { name: "Theme" }));
  expect(await screen.findByRole("menuitemradio", { name: expected })).toHaveAttribute("aria-checked", "true");
});

it("retains a keyboard selection across a parent rerender", async () => {
  const user = userEvent.setup();
  const form = (initial: "light" | "dark") => (
    <UIProvider locale="en">
      <ThemeToggle initial={initial} />
    </UIProvider>
  );
  const view = render(form("light"));
  const toggle = screen.getByRole("button", { name: "Theme" });
  toggle.focus();
  await user.keyboard("{Enter}");
  await waitFor(() => expect(screen.getByRole("menuitemradio", { name: "Light" })).toHaveFocus());
  await user.keyboard("{ArrowDown}");
  await waitFor(() => expect(screen.getByRole("menuitemradio", { name: "Dark" })).toHaveFocus());
  await user.keyboard("{Enter}");
  await waitFor(() => expect(toggle).toHaveFocus());
  expect(document.cookie).toContain("resana_theme=dark");
  expect(document.documentElement.dataset.theme).toBe("dark");
  document.cookie = "resana_theme=system; path=/";
  view.rerender(form("light"));
  await user.keyboard("{Enter}");
  expect(await screen.findByRole("menuitemradio", { name: "Dark" })).toHaveAttribute("aria-checked", "true");
  await user.keyboard("{Escape}");
  await waitFor(() => expect(toggle).toHaveFocus());
});

it("hydrates from the server choice and follows the saved system setting", async () => {
  const media = Object.assign(new EventTarget(), { matches: true });
  vi.stubGlobal("matchMedia", () => media);
  const menu = (
    <UIProvider locale="en">
      <ThemeToggle initial="dark" />
    </UIProvider>
  );
  document.cookie = "resana_theme=system; path=/";
  const host = document.createElement("div");
  host.innerHTML = renderToString(menu);
  expect(host.querySelector(".lucide-moon")).toBeTruthy();
  const mismatch = vi.fn();
  let root: ReturnType<typeof hydrateRoot> | undefined;
  try {
    await act(async () => {
      root = hydrateRoot(host, menu, { onRecoverableError: mismatch });
    });
    expect(mismatch).not.toHaveBeenCalled();
    expect(host.querySelector(".lucide-monitor")).toBeTruthy();
    media.dispatchEvent(new Event("change"));
    expect(document.documentElement.dataset.theme).toBe("dark");
    media.matches = false;
    media.dispatchEvent(new Event("change"));
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(document.cookie).toContain("resana_theme=system");
  } finally {
    await act(async () => {
      root?.unmount();
    });
  }
});
