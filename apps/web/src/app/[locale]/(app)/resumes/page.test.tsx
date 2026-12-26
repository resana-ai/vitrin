import { screen, within } from "@testing-library/react";
import type { ComponentProps } from "react";
import { expect, it, vi } from "vitest";
import { renderUI, translator } from "@/test/intl";
import ResumesPage from "./page";

const item = vi.hoisted(() => ({ locale: "en" as "en" | "fa", title: "" }));
vi.mock("next-intl/server", () => ({
  getTranslations: async (name: string) => translator(name, item.locale),
  getLocale: async () => item.locale,
  setRequestLocale: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams() }));
vi.mock("@/i18n/navigation", () => ({
  Link: (props: ComponentProps<"a">) => <a {...props} />,
  usePathname: () => "/resumes",
  useRouter: () => ({ replace: vi.fn() }),
}));
vi.mock("@/lib/mutations", () => ({ deleteResume: vi.fn(), restoreResume: vi.fn(), duplicateResume: vi.fn() }));
vi.mock("@/lib/session", () => ({ getMe: async () => null }));
vi.mock("@/lib/api/raw", () => ({ call: async () => ({ response: new Response("{}") }) }));
vi.mock("@/lib/api/server", () => ({
  unwrap: () => [{ id: "resume-one", title: item.title, updated_at: "2025-09-01T02:38:15Z", deleted_at: "2025-09-01T02:38:15Z" }],
}));
vi.mock("@/lib/copilot", () => ({ copilotContext: vi.fn() }));
vi.mock("@/components/next-steps", () => ({ NextSteps: () => null }));
vi.mock("@/components/product-figure", () => ({ ProductFigure: () => null }));
vi.mock("@/components/copilot-review", () => ({ CopilotReview: () => null }));
vi.mock("@/components/pager", () => ({ Pager: () => null, param: (params: Record<string, string>, key: string) => params[key] }));

it.each(["en", "fa"] as const)("keeps the whole title and the correct named actions in both lists in %s", async (locale) => {
  item.locale = locale;
  item.title = (locale === "en" ? "InternationalAccessibilityDesigner" : "طراح‌دسترس‌پذیری‌بین‌المللی").repeat(4);
  const t = translator("resumes", locale) as unknown as (key: string, values?: Record<string, string>) => string;
  for (const trash of [false, true]) {
    const view = await ResumesPage({ params: Promise.resolve({ locale }), searchParams: Promise.resolve(trash ? { view: "trash" } : {}) });
    const { unmount } = renderUI(view, locale);
    const row = within(screen.getByRole("listitem"));
    expect(row.getByText(item.title).closest("div")).toHaveClass("[overflow-wrap:anywhere]");
    if (trash) {
      expect(row.getByRole("button", { name: t("restore") })).toHaveClass("max-sm:min-h-11");
      expect(row.queryByRole("link")).toBeNull();
    } else {
      for (const key of ["file", "copy", "remove"]) {
        const action = row.getByRole(key === "file" ? "link" : "button", { name: t(key, { title: item.title }) });
        expect(action).toHaveClass("max-sm:size-11");
        expect(action.querySelector("svg[aria-hidden=true]")).not.toBeNull();
      }
    }
    unmount();
  }
});
