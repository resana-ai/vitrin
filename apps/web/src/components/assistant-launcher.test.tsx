import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { UIProvider } from "@resana/ui/provider";
import { renderToString } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { AssistantLauncher, launcherHref, PublicAssistant, useAssistantLauncher } from "./assistant-launcher";
import { playbooks } from "./copilot-review";

const context = { url: "https://resana.test/copilot", org: "org_example" };

function Header({ locale, personal = false }: { locale: "fa" | "en"; personal?: boolean }) {
  const launcher = useAssistantLauncher();
  return (
    <UIProvider locale={locale}>
      <button onClick={launcher.open}>Open</button>
      <AssistantLauncher
        {...launcher}
        locale={locale}
        context={personal ? { url: context.url, signedIn: true } : context}
        pathname="/settings/AN-IDENTIFIER-NOT-TO-SHARE"
      />
    </UIProvider>
  );
}

it.each(["en", "fa"] as const)("prepares a scoped %s workflow without starting it", async (locale) => {
  const user = userEvent.setup();
  const open = vi.spyOn(window, "open").mockImplementation(() => null);
  try {
    render(<Header locale={locale} />);
    const trigger = screen.getByRole("button", { name: "Open" });
    trigger.focus();
    await user.keyboard("{Enter}");
    const dialog = within(await screen.findByRole("dialog"));
    const tasks = dialog.getByRole("combobox");
    const launch = dialog.getByRole("link");
    expect(launch).toHaveAttribute("rel", "noopener noreferrer");
    expect(launch).toHaveAttribute("target", "_blank");
    for (const plan of playbooks) {
      await user.selectOptions(tasks, plan.id);
      const url = new URL(launch.getAttribute("href")!);
      expect(url.origin + url.pathname).toBe(context.url);
      expect(url.searchParams.get("org")).toBe(context.org);
      expect(url.searchParams.get("lang")).toBe(locale);
      expect(url.searchParams.get("playbook")).toBe(plan.id);
      expect(url.href).not.toContain("IDENTIFIER");
      expect(url.hash).toBe("");
      expect(dialog.getByText(plan.steps[0][locale])).toBeVisible();
      const modes = dialog.getByRole("radiogroup");
      for (const mode of ["raw", "risks", "actions"]) {
        const input = modes.querySelector<HTMLInputElement>(`[value="${mode}"]`)!;
        await user.click(input);
        expect(input).toBeChecked();
        expect(new URL(launch.getAttribute("href")!).searchParams.get("guidance")).toBe(mode);
      }
    }
    expect(open).not.toHaveBeenCalled();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(trigger).toHaveFocus();
  } finally {
    open.mockRestore();
  }
});

it.each(["en", "fa"] as const)("enables the %s public assistant when its dialog can open", async (locale) => {
  const user = userEvent.setup();
  const header = (
    <UIProvider locale={locale}>
      <PublicAssistant locale={locale} url={context.url} />
    </UIProvider>
  );
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = renderToString(header);
  const name = locale === "fa" ? "دستیار رسانا" : "Resana Copilot";
  const trigger = within(host).getByRole("button", { name });
  expect(trigger).toBeDisabled();
  render(header, { container: host, hydrate: true });
  expect(trigger).toBeEnabled();
  await user.click(trigger);
  expect(await screen.findByRole("dialog", { name })).toBeVisible();
  await user.keyboard("{Escape}");
  expect(trigger).toHaveFocus();
});

it.each(["en", "fa"] as const)("hands off just the public task and language in %s", async (locale) => {
  const user = userEvent.setup();
  render(
    <UIProvider locale={locale}>
      <PublicAssistant locale={locale} url={context.url} />
    </UIProvider>
  );
  const trigger = screen.getByRole("button", { name: locale === "fa" ? "دستیار رسانا" : "Resana Copilot" });
  trigger.focus();
  await user.keyboard("{Enter}");
  expect(trigger).toHaveAttribute("aria-expanded", "true");
  const dialog = within(await screen.findByRole("dialog"));
  expect(dialog.queryByRole("radiogroup")).toBeNull();
  const tasks = dialog.getByRole("combobox");
  for (const plan of playbooks) {
    await user.selectOptions(tasks, plan.id);
    const url = new URL(dialog.getByRole("link").getAttribute("href")!);
    expect(url.origin + url.pathname).toBe(context.url);
    expect([...url.searchParams]).toEqual([["lang", locale], ["playbook", plan.id]]);
    expect(url.hash).toBe("");
    expect(dialog.getByText(plan.steps[0][locale])).toBeVisible();
  }
  await user.keyboard("{Escape}");
  expect(trigger).toHaveAttribute("aria-expanded", "false");
  expect(trigger).toHaveFocus();
});

it.each(["en", "fa"] as const)("gives a signed-in person without a workspace an unscoped review in %s", async (locale) => {
  const user = userEvent.setup();
  render(<Header locale={locale} personal />);
  const trigger = screen.getByRole("button", { name: "Open" });
  trigger.focus();
  await user.keyboard("{Enter}");
  const dialog = within(await screen.findByRole("dialog"));
  expect(dialog.getByText(locale === "fa" ? /فضای کارتان/ : /Choose your workspace/)).toBeVisible();
  expect(dialog.queryByRole("radiogroup")).toBeNull();
  for (const plan of playbooks) {
    await user.selectOptions(dialog.getByRole("combobox"), plan.id);
    const url = new URL(dialog.getByRole("link").getAttribute("href")!);
    expect(url.origin + url.pathname).toBe(context.url);
    expect([...url.searchParams]).toEqual([["lang", locale], ["playbook", plan.id]]);
    expect(url.hash).toBe("");
  }
  await user.keyboard("{Escape}");
  expect(trigger).toHaveFocus();
});

it("restores the public button after a touch click that did not move focus", async () => {
  const user = userEvent.setup();
  render(
    <UIProvider locale="en">
      <button type="button">Previously used</button>
      <PublicAssistant locale="en" url={context.url} />
    </UIProvider>,
  );
  const previous = screen.getByRole("button", { name: "Previously used" });
  const trigger = screen.getByRole("button", { name: "Resana Copilot" });
  previous.focus();
  // A real focusable neighbor makes sure the header's fallback alone cannot pass.
  const visible = vi.spyOn(previous, "getClientRects").mockReturnValue([new DOMRect()] as unknown as DOMRectList);
  try {
    fireEvent.click(trigger);
    await screen.findByRole("dialog");
    await user.keyboard("{Escape}");
    expect(trigger).toHaveFocus();
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  } finally {
    visible.mockRestore();
  }
});

it.each(["en", "fa"])("keeps the initial task in direct links without copying page data in %s", (locale) => {
  const path = "/letters/PRIVATE-RECORD";
  for (const entry of [context, { url: context.url, signedIn: true }]) {
    const url = new URL(launcherHref(entry, locale, path));
    expect(url.origin + url.pathname).toBe(context.url);
    expect(Object.fromEntries(url.searchParams)).toEqual({
      lang: locale,
      playbook: "job_search",
      ...("org" in entry ? { org: context.org } : {}),
    });
    expect(url.href).not.toContain("PRIVATE-RECORD");
  }
});
