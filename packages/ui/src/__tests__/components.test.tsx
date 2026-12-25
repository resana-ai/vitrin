import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { type ReactNode, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { AppShell, isActive, MobileShell } from "../app-shell";
import { PageHeader } from "../page-header";
import { Badge } from "../badge";
import { Button } from "../button";
import { BarList, Funnel } from "../chart";
import { JalaliCalendar } from "../date-picker";
import { EmptyState } from "../empty-state";
import { Field } from "../field";
import { Input } from "../input";
import { Kanban } from "../kanban";
import { OtpInput } from "../otp-input";
import { ProductIcon, ProductLogo, ProductMark } from "../product-icon";
import { Progress } from "../progress";
import { UIProvider } from "../provider";
import { Steps } from "../steps";
import { ThemeToggle } from "../theme";
import { Toaster, toast } from "../toast";

const fa = (ui: ReactNode) => render(<UIProvider locale="fa">{ui}</UIProvider>);

describe("Button", () => {
  it("blocks repeated submits while loading", async () => {
    const onClick = vi.fn();
    fa(
      <Button loading onClick={onClick}>
        ارسال
      </Button>,
    );
    const button = screen.getByRole("button", { name: "ارسال" });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
    await userEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("renders links with button styles via asChild", () => {
    fa(
      <Button asChild variant="outline">
        <a href="/jobs">آگهی‌ها</a>
      </Button>,
    );
    expect(screen.getByRole("link", { name: "آگهی‌ها" })).toHaveAttribute("data-slot", "button");
  });
});

describe("Field", () => {
  it("wires label, hint and error to the control", () => {
    fa(
      <Field label="موبایل" hint="مثلاً ۰۹۱۲…" error="شماره معتبر نیست" required>
        <Input type="tel" />
      </Field>,
    );
    const input = screen.getByLabelText(/موبایل/);
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAttribute("aria-required", "true");
    expect(input).toHaveAttribute("dir", "ltr");
    expect(input).toHaveAccessibleDescription("شماره معتبر نیست");
    expect(screen.getByRole("alert")).toHaveTextContent("شماره معتبر نیست");
  });
});

describe("OtpInput", () => {
  function Harness({ onComplete }: { onComplete: (code: string) => void }) {
    const [value, setValue] = useState("");
    return <OtpInput label="کد پیامکی" value={value} onChange={setValue} onComplete={onComplete} />;
  }

  it("accepts a pasted Persian code and completes", async () => {
    const onComplete = vi.fn();
    fa(<Harness onComplete={onComplete} />);
    const boxes = within(screen.getByRole("group", { name: "کد پیامکی" })).getAllByRole("textbox");
    expect(boxes).toHaveLength(6);
    await userEvent.click(boxes[0] as HTMLElement);
    await userEvent.paste("۱۲۳۴۵۶");
    expect(onComplete).toHaveBeenCalledWith("123456");
    expect(boxes.map((b) => (b as HTMLInputElement).value).join("")).toBe("123456");
  });

  it("moves to the next box while typing", async () => {
    fa(<Harness onComplete={() => {}} />);
    const boxes = within(screen.getByRole("group")).getAllByRole("textbox");
    await userEvent.click(boxes[0] as HTMLElement);
    await userEvent.keyboard("4");
    expect(boxes[1]).toHaveFocus();
  });
});

describe("JalaliCalendar", () => {
  it("shows the Jalali month and selects a day with the keyboard", async () => {
    const onSelect = vi.fn();
    fa(<JalaliCalendar value="2026-10-22" today="2026-10-22" onSelect={onSelect} />);
    expect(screen.getByRole("grid", { name: "مهر ۱۴۰۵" })).toBeInTheDocument();
    const selected = screen.getByRole("button", { current: "date" });
    expect(selected).toHaveTextContent("۳۰");
    selected.focus();
    // In RTL, ArrowLeft moves forward in time: 30 Mehr → 1 Aban
    await userEvent.keyboard("{ArrowLeft}{Enter}");
    expect(onSelect).toHaveBeenCalledWith("2026-10-23");
    expect(screen.getByRole("grid", { name: "آبان ۱۴۰۵" })).toBeInTheDocument();
  });

  it("disables days outside min/max", () => {
    render(
      <UIProvider locale="en">
        <JalaliCalendar value="2026-10-22" today="2026-10-22" min="2026-10-20" onSelect={() => {}} />
      </UIProvider>,
    );
    const nineteenth = screen.getByRole("button", { name: /Mehr 27, 1405/ });
    expect(nineteenth).toBeDisabled();
  });
});

describe("brand", () => {
  it("gives every icon instance its own gradient ids", () => {
    const { container } = render(
      <>
        <ProductIcon product="moaref" label="Moaref" />
        <ProductIcon product="moaref" />
        <ProductMark product="fori" />
        <ProductLogo product="pazira" lang="fa" />
      </>,
    );
    const ids = Array.from(container.querySelectorAll("[id]")).map((el) => el.id);
    expect(ids.length).toBeGreaterThan(4);
    expect(new Set(ids).size).toBe(ids.length);
    expect(screen.getByRole("img", { name: "Moaref" })).toBeInTheDocument();
  });

  it("puts the product mark in empty states", () => {
    fa(
      <EmptyState
        product="pazira"
        title="هنوز نیروی جدیدی نیست"
        steps={["یک", "دو"]}
        actions={<Button>افزودن</Button>}
      />,
    );
    expect(screen.getByRole("heading", { name: "هنوز نیروی جدیدی نیست" })).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });
});

describe("feedback", () => {
  it("announces toasts", async () => {
    fa(<Toaster />);
    act(() => {
      toast({ title: "ذخیره شد", tone: "success" });
    });
    expect(await screen.findByText("ذخیره شد")).toBeInTheDocument();
    // the live region is named in the reader's language, with its shortcut
    expect(screen.getByRole("region", { name: /اعلان‌ها \(F8\)/ })).toBeInTheDocument();
  });

  it("exposes progress values under the bar's name", () => {
    fa(<Progress value={40} valueText="۲ از ۵" label="مدارک" />);
    const bar = screen.getByRole("progressbar", { name: "مدارک" });
    expect(bar).toHaveAttribute("aria-valuenow", "40");
    expect(bar).toHaveAttribute("aria-valuetext", "۲ از ۵");
    fa(<Progress value={10} aria-label="ارسال گروهی" />);
    expect(screen.getByRole("progressbar", { name: "ارسال گروهی" })).toHaveAttribute("aria-valuenow", "10");
  });

  it("marks the current step", () => {
    fa(
      <Steps
        current={1}
        steps={[
          { id: "a", label: "شعبه" },
          { id: "b", label: "شیفت" },
          { id: "c", label: "رزرو" },
        ]}
      />,
    );
    expect(screen.getByText("شیفت").closest("li")).toHaveAttribute("aria-current", "step");
  });
});

describe("data display", () => {
  it("gives charts an accessible data table", () => {
    fa(
      <>
        <BarList
          caption="معرفی به تفکیک کانال"
          data={[
            { label: "بله", value: 12 },
            { label: "تلگرام", value: 4 },
          ]}
        />
        <Funnel
          caption="قیف"
          stages={[
            { label: "اپلای", value: 100 },
            { label: "رزرو", value: 60 },
          ]}
          conversionLabel={(r) => `${Math.round(r * 100)}%`}
        />
      </>,
    );
    expect(screen.getByRole("table", { name: "معرفی به تفکیک کانال" })).toBeInTheDocument();
    expect(screen.getByText("↓ 60%")).toBeInTheDocument();
  });

  it("draws no bar for zero, and a visible sliver for a small value", () => {
    const { container } = fa(
      <BarList
        caption="کانال‌ها"
        data={[
          { label: "بله", value: 0 },
          { label: "تلگرام", value: 1 },
          { label: "لینک", value: 400 },
        ]}
      />,
    );
    const widths = [...container.querySelectorAll<HTMLElement>("[aria-hidden] .h-2 > div")].map((bar) => bar.style.width);
    expect(widths).toEqual(["0%", "2%", "100%"]);
  });

  it("moves kanban cards through the keyboard menu", async () => {
    const onMove = vi.fn();
    fa(
      <Kanban
        onMove={onMove}
        columns={[
          { id: "new", title: "جدید", cards: [{ id: "ref_1", label: "سینا", content: <p>سینا</p> }] },
          { id: "review", title: "در حال بررسی", cards: [] },
        ]}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: /سینا/ }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "در حال بررسی" }));
    expect(onMove).toHaveBeenCalledWith("ref_1", "review");
  });

  it("renders badges with text, never colour alone", () => {
    fa(
      <Badge tone="success" dot>
        استخدام شد
      </Badge>,
    );
    expect(screen.getByText("استخدام شد")).toBeInTheDocument();
  });
});

describe("shells", () => {
  it("highlights the active section", () => {
    expect(isActive("/referrals/ref_1", { href: "/referrals" })).toBe(true);
    expect(isActive("/referrals", { href: "/", exact: true })).toBe(false);
    fa(
      <AppShell
        brand={<span>معرف</span>}
        navLabel="منوی اصلی"
        pathname="/referrals/board"
        nav={[
          {
            items: [
              { href: "/", label: "خانه" },
              { href: "/referrals", label: "معرفی‌ها" },
            ],
          },
        ]}
      >
        <p>محتوا</p>
      </AppShell>,
    );
    const nav = screen.getAllByRole("navigation", { name: "منوی اصلی" })[0] as HTMLElement;
    expect(within(nav).getByRole("link", { name: "معرفی‌ها" })).toHaveAttribute("aria-current", "page");
    expect(within(nav).getByRole("link", { name: "خانه" })).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("main")).toHaveTextContent("محتوا");
    // One brand in the DOM: a hidden duplicate would capture the SVG's url(#id) references.
    expect(screen.getAllByText("معرف")).toHaveLength(1);
    expect(screen.getByRole("banner")).toContainElement(screen.getByText("معرف"));
  });

  it("leads the navigation with Copilot, shows the page's banner and puts the page's icon beside its title", () => {
    fa(
      <AppShell
        brand={<span>فوری</span>}
        navLabel="منوی اصلی"
        pathname="/branches"
        copilot={{ href: "https://core.example.com/copilot?from=fori", label: "دستیار رسانا" }}
        banner={<p>پیشنهاد دستیار</p>}
        nav={[
          {
            items: [
              { href: "/dashboard", label: "خانه", icon: <svg data-testid="home-icon" /> },
              { href: "/branches", label: "شعبه‌ها", icon: <svg data-testid="branch-icon" /> },
            ],
          },
        ]}
      >
        <PageHeader title="شعبه‌ها" device={false} />
      </AppShell>,
    );
    const nav = screen.getAllByRole("navigation", { name: "منوی اصلی" })[0] as HTMLElement;
    const links = within(nav).getAllByRole("link");
    expect(links[0]).toHaveAccessibleName(/دستیار رسانا/);
    expect(links[0]).toHaveAttribute("href", "https://core.example.com/copilot?from=fori");
    expect(screen.getByText("پیشنهاد دستیار")).toBeInTheDocument();
    const header = screen.getByRole("heading", { level: 1, name: "شعبه‌ها" }).closest("header") as HTMLElement;
    expect(within(header).getByTestId("branch-icon").closest(".icon-tile")).not.toBeNull();
    expect(within(header).queryByTestId("home-icon")).toBeNull();
  });

  it("renders bottom tabs on mobile portals", () => {
    fa(
      <MobileShell
        brand={<span>پذیرا</span>}
        navLabel="پرتال"
        pathname="/tasks"
        tabs={[{ href: "/tasks", label: "کارها", icon: <svg /> }]}
      >
        <p>کارهای امروز</p>
      </MobileShell>,
    );
    expect(screen.getByRole("link", { name: "کارها" })).toHaveAttribute("aria-current", "page");
  });

  it("counts on a bottom tab in the reader's digits", () => {
    const tab = { href: "/documents", label: "مدارک", icon: <svg />, badge: 3 };
    const { unmount } = fa(
      <MobileShell brand={<span>پذیرا</span>} navLabel="پرتال" pathname="/" tabs={[tab]}>
        <p />
      </MobileShell>,
    );
    expect(screen.getByRole("link", { name: /مدارک/ })).toHaveTextContent("۳");
    unmount();
    render(
      <UIProvider locale="en">
        <MobileShell brand={<span>Pazira</span>} navLabel="Portal" pathname="/" tabs={[{ ...tab, label: "Documents" }]}>
          <p />
        </MobileShell>
      </UIProvider>,
    );
    expect(screen.getByRole("link", { name: /Documents/ })).toHaveTextContent("3");
  });

  it("switches the theme and remembers it", async () => {
    fa(<ThemeToggle initial="light" />);
    await userEvent.click(screen.getByRole("button", { name: "پوسته" }));
    await userEvent.click(await screen.findByRole("menuitemradio", { name: /تیره/ }));
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(document.cookie).toContain("resana_theme=dark");
  });
});

describe("Workspace preferences", () => {
  it("matches Persian spelling variants, restores the full menu and remembers row density", async () => {
    const user = userEvent.setup();
    const view = (
      <UIProvider locale="en">
        <AppShell
          brand="Hire"
          navLabel="Workspace"
          nav={[{ items: [{ href: "/team", label: "هم‌تیمی ۲" }, { href: "/list", label: "کارها" }] }]}
          pathname="/team"
        >
          <table><tbody data-slot="table-body" /></table>
        </AppShell>
      </UIProvider>
    );
    const first = render(view);
    const search = screen.getByRole("searchbox", { name: "Search navigation" });
    await user.type(search, "هم تيمي 2");
    expect(screen.getByRole("link", { name: "هم‌تیمی ۲" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "کارها" })).toBeNull();
    await user.keyboard("{Escape}");
    expect(screen.getByRole("link", { name: "کارها" })).toBeInTheDocument();
    const toggle = () => screen.getByRole("button", { name: "Compact rows" });
    await user.click(toggle());
    expect(toggle().closest("[data-density]")).toHaveAttribute("data-density", "compact");
    first.unmount();
    render(view);
    expect(toggle()).toHaveAttribute("aria-pressed", "true");
    await user.click(toggle());
    expect(toggle()).toHaveAttribute("aria-pressed", "false");
    window.localStorage.removeItem("resana.tableDensity");
  });

  it("retains the control's existing description and required state when a field fails validation", () => {
    render(
      <UIProvider locale="en">
        <p id="inbox-help">Team inbox</p>
        <Field label="Email" error="Invalid address">
          <input id="email" aria-describedby="inbox-help" aria-required />
        </Field>
      </UIProvider>,
    );
    const input = screen.getByRole("textbox");
    expect(input).toHaveAccessibleDescription("Team inbox Invalid address");
    expect(input).toHaveAttribute("aria-required", "true");
    expect(input).toHaveAttribute("aria-invalid", "true");
  });
});
