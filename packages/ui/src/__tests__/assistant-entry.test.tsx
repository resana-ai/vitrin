import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { AppShell, type CopilotEntry } from "../app-shell";
import { UIProvider } from "../provider";

const href = "https://core.example.test/copilot?lang=fa&playbook=review";
function view(locale: "en" | "fa", copilot?: CopilotEntry) {
  render(
    <UIProvider locale={locale}>
      <AppShell brand="Example" navLabel="Sections" pathname="/" nav={[]} copilot={copilot}>
        <h1>Review</h1>
      </AppShell>
    </UIProvider>,
  );
  return within(screen.getByRole("banner"));
}
describe("Header assistant", () => {
  it("keeps the header empty of assistant actions without the caller's context", () => {
    expect(view("fa").queryByRole("link")).toBeNull();
  });
  it("links to the supplied route without copying private page fields", () => {
    const link = view("fa", { href, label: "رسانا" }).getByRole("link", { name: "دستیار هوشمند" });
    expect(link).toHaveAttribute("href", href);
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });
  it("supports Enter and primary click without intercepting a modified click", async () => {
    const open = vi.fn();
    const user = userEvent.setup();
    const link = view("en", { href, label: "Resana", onOpen: open }).getByRole("link", { name: "AI assistant" });
    expect(open).not.toHaveBeenCalled();
    link.focus();
    await user.keyboard("{Enter}");
    expect(open).toHaveBeenCalledTimes(1);
    await user.click(link);
    expect(open).toHaveBeenCalledTimes(2);
    for (const modifier of ["shiftKey", "ctrlKey", "metaKey", "altKey"]) {
      expect(fireEvent.click(link, { [modifier]: true })).toBe(true);
    }
    expect(open).toHaveBeenCalledTimes(2);
  });
});
