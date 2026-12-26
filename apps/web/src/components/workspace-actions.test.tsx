import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { MESSAGES, renderUI } from "@/test/intl";
import { chapters } from "./feature-chapters";
import { FeatureMenu } from "./feature-menu";
import { Shell } from "./shell";

const push = vi.fn();
vi.mock("@/i18n/navigation", () => ({ Link: "a", usePathname: () => "/resumes", useRouter: () => ({ push }) }));

beforeEach(() => vi.clearAllMocks());

it.each(["en", "fa"] as const)("opens all %s chapter links from the keyboard, closes with Escape and keeps focus", async (locale) => {
  const user = userEvent.setup();
  renderUI(<FeatureMenu />, locale);
  const trigger = screen.getByRole("button", { name: locale === "fa" ? "امکانات" : "Features" });
  trigger.focus();
  await user.keyboard("{Enter}");
  const menu = within(await screen.findByRole("menu"));
  const prefix = "/reference/index.html?lang=" + locale + "&section=";
  const items = menu.getAllByRole("menuitem");
  const indexed = new Map(items.map((item) => [item.getAttribute("href"), item]));
  for (const chapter of chapters) {
    expect(indexed.get(prefix + "handbook&item=" + encodeURIComponent(chapter.id))).toHaveTextContent(chapter[locale]);
  }
  for (const section of ["handbook", "workflows", "events", "api"]) {
    expect(indexed.get(prefix + section)).toHaveAccessibleName();
  }
  expect(indexed.get("/docs")).toHaveAccessibleName();
  await user.keyboard("{Escape}");
  await waitFor(() => expect(trigger).toHaveFocus());
  expect(screen.queryByRole("menu")).not.toBeInTheDocument();
});

it.each(["en", "fa"] as const)("offers sign out only via POST and routes a %s selection to the right page", async (locale) => {
  const user = userEvent.setup();
  const labels = MESSAGES[locale].shell;
  renderUI(<Shell brand="Workspace" userName="Sam" staff={false}>Overview</Shell>, locale);
  expect(screen.getAllByRole("link", { name: labels.resumes })[0]).toHaveAttribute("aria-current", "page");
  expect(screen.queryByRole("link", { name: labels.console })).toBeNull();
  await user.click(screen.getByRole("button", { name: labels.account }));
  const logout = await screen.findByRole("menuitem", { name: labels.signOut });
  expect(logout.closest("form")).toHaveAttribute("method", "post");
  expect(logout.closest("form")).toHaveAttribute("action", "/api/auth/logout");
  await user.keyboard("{Escape}");
  expect(push).not.toHaveBeenCalled();
  await user.keyboard("{Control>}k{/Control}");
  const field = await screen.findByRole("combobox");
  await waitFor(() => expect(field).toHaveFocus());
  await user.type(field, labels.shares);
  await user.keyboard("{Enter}");
  expect(push).toHaveBeenCalledExactlyOnceWith("/shares");
});

it("shows role-specific navigation to an eligible user", () => {
  const labels = MESSAGES.en.shell;
  renderUI(<Shell brand="Workspace" userName="Sam" staff>
    Workspace
  </Shell>, "en");
  expect(screen.getAllByRole("link", { name: labels.console })[0]).toHaveAttribute("href", "/console");
});
