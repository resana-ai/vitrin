"use client";

import { Menu, Rows3, PanelLeft, Search, Sparkles } from "lucide-react";
import { type ComponentType, type ReactNode, createContext, useContext, useEffect, useState } from "react";
import { Button } from "./button";
import { IconTile } from "./icon-tile";
import { cn } from "./lib/cn";
import { localizeDigits } from "./lib/format";
import { useUI } from "./provider";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "./sheet";

export interface NavItem {
  href: string;
  label: string;
  icon?: ReactNode;
  /** Count or status shown at the end of the item (e.g. items waiting for review). */
  badge?: ReactNode;
  /** Only active on an exact path match (for "/" style home items). */
  exact?: boolean;
}

/** Resana Copilot as the first entry of the navigation, when the product runs on the stack. */
export interface CopilotEntry {
  href: string;
  label: string;
  /** Opens Copilot in place (the dock); the link stays for a new tab and for no script. */
  onOpen?: () => void;
}

/** Keep modified clicks and the no-script link usable even with the in-place assistant. */
function HeaderAssistant({ entry }: { entry: CopilotEntry }) {
  const { locale } = useUI();
  const label = locale === "fa" ? "دستیار هوشمند" : "AI assistant";
  return (
    <a
      data-slot="header-assistant"
      href={entry.href}
      aria-label={label}
      title={entry.label || label}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(event) => {
        if (!entry.onOpen || event.defaultPrevented || event.button !== 0 ||
            event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return;
        event.preventDefault();
        event.currentTarget.focus({ preventScroll: true });
        entry.onOpen();
      }}
      className="inline-flex size-11 shrink-0 items-center justify-center gap-2 rounded-control text-sm font-medium text-fg hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:h-10 sm:w-auto sm:border sm:border-line sm:px-3"
    >
      <Sparkles aria-hidden className="size-[1.125rem] shrink-0" />
      <span className="hidden whitespace-nowrap sm:inline">{locale === "fa" ? "دستیار" : "Assistant"}</span>
    </a>
  );
}

export interface NavSection {
  title?: string;
  items: NavItem[];
}

export type LinkComponent = ComponentType<{
  href: string;
  className?: string;
  children: ReactNode;
  "aria-current"?: "page" | undefined;
  onClick?: () => void;
}>;

const DefaultLink: LinkComponent = ({ href, children, ...props }) => (
  <a href={href} {...props}>
    {children}
  </a>
);

const RouteIconContext = createContext<ReactNode>(null);

/** The current page's own icon on a lit tile; `PageHeader` shows it beside the title. */
export function RouteTile({ className }: { className?: string }) {
  const icon = useContext(RouteIconContext);
  if (!icon) return null;
  return (
    <IconTile size="lg" className={className}>
      {icon}
    </IconTile>
  );
}

function activeIcon(sections: NavSection[], pathname: string): ReactNode {
  const matches = sections
    .flatMap((section) => section.items)
    .filter((item) => item.icon && isActive(pathname, item))
    .sort((a, b) => b.href.length - a.href.length);
  return matches[0]?.icon ?? null;
}

export function isActive(pathname: string, item: Pick<NavItem, "href" | "exact">): boolean {
  if (item.exact || item.href === "/") return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

const densityKey = "resana.tableDensity";

function navigationTerm(value: string) {
  return value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[يى]/gu, "ی")
    .replace(/ك/gu, "ک")
    .replace(/[۰-۹٠-٩]/gu, (digit) => String(digit.charCodeAt(0) % 16))
    .replace(/\s|\u200c|\u200d|\u0640|[\u064b-\u065f]/gu, "");
}

// Storage can be disabled in embedded and private browsing contexts.
function useTableDensity() {
  const [dense, setDense] = useState(false);
  useEffect(() => {
    function sync(event?: StorageEvent) {
      if (event?.key && event.key !== densityKey) return;
      try {
        setDense(window.localStorage.getItem(densityKey) === "compact");
      } catch {
        // Keep the in-memory preference.
      }
    }
    sync();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  function toggleDensity() {
    setDense(!dense);
    try {
      window.localStorage.setItem(densityKey, dense ? "comfortable" : "compact");
    } catch {
      // Still usable until the tab is closed.
    }
  }
  return { dense, toggleDensity };
}

function NavList({
  sections,
  pathname,
  Link,
  onNavigate,
  copilot,
}: {
  sections: NavSection[];
  pathname: string;
  Link: LinkComponent;
  onNavigate?: () => void;
  copilot?: CopilotEntry | undefined;
}) {
  const { locale } = useUI();
  const [query, setQuery] = useState("");
  const term = navigationTerm(query);
  const visible = sections
    .map((section) => ({
      ...section,
      items: section.items.filter((item) =>
        [section.title, item.label, item.href].some((value) => value && navigationTerm(value).includes(term)),
      ),
    }))
    .filter((section) => section.items.length > 0);
  return (
    <div className="workspace-nav">
      <label className="workspace-nav-search">
        <Search aria-hidden />
        <input
          type="search"
          autoComplete="off"
          value={query}
          aria-label={locale === "fa" ? "جست‌وجو در منو" : "Search navigation"}
          placeholder={locale === "fa" ? "پیدا کردن بخش…" : "Find a section…"}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape" && query) {
              event.preventDefault();
              event.stopPropagation();
              setQuery("");
            }
          }}
        />
      </label>
      {term && !visible.length ? (
        <p role="status" className="px-2 text-sm text-muted">
          {locale === "fa" ? "بخشی پیدا نشد." : "No matching sections."}
        </p>
      ) : null}
      {copilot ? (
        <a
          href={copilot.href}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(event) => {
            onNavigate?.();
            if (!copilot.onOpen || event.button !== 0 || event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return;
            event.preventDefault();
            copilot.onOpen();
          }}
          className="workspace-copilot"
        >
          <Sparkles className="size-5" aria-hidden />
          <span className="flex-1 truncate">{copilot.label}</span>
          <span aria-hidden className="rounded-md bg-white/10 px-1.5 py-0.5 text-[0.625rem] font-bold tracking-wider">AI</span>
        </a>
      ) : null}
      {visible.map((section, s) => (
        <div key={s} className="flex flex-col">
          {section.title ? <p className="eyebrow pb-2">{section.title}</p> : null}
          <ul className="flex flex-col gap-0.5">
            {section.items.map((item) => {
              const active = isActive(pathname, item);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    onClick={onNavigate}
                    className="transition-colors"
                  >
                    {item.icon}
                    <span className="flex-1 truncate">{item.label}</span>
                    {item.badge ? <span className="shrink-0">{item.badge}</span> : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

export interface AppShellProps {
  /** Product brand block (icon + name), rendered by a Server Component so its art stays on the server. */
  brand: ReactNode;
  /** Separate server instance, avoiding duplicate SVG references when the drawer opens. */
  drawerBrand?: ReactNode;
  nav: NavSection[];
  /** Current path without the locale prefix (next-intl's usePathname). */
  pathname: string;
  /** Next.js / next-intl Link for client-side navigation. */
  linkComponent?: LinkComponent;
  /** Start of the top bar: organisation switcher, search. */
  topbarStart?: ReactNode;
  /** End of the top bar: product switcher, theme, language, account. */
  topbarEnd?: ReactNode;
  /** Bottom of the sidebar: plan, help, version. */
  sidebarFooter?: ReactNode;
  /** Title of the mobile navigation drawer (for screen readers). */
  navLabel: string;
  /** Leads the navigation with Resana Copilot. */
  copilot?: CopilotEntry | undefined;
  /** A strip under the top bar, above the page (Copilot's suggestions for the page). */
  banner?: ReactNode;
  children: ReactNode;
}

/**
 * The desktop rail can be hidden to give tables the full width. Phones use a modal drawer.
 * The full product and workspace label remains in the drawer on compact phones.
 */
export function AppShell({
  brand,
  drawerBrand,
  nav,
  pathname,
  linkComponent: Link = DefaultLink,
  topbarStart,
  topbarEnd,
  sidebarFooter,
  navLabel,
  copilot,
  banner,
  children,
}: AppShellProps) {
  const { dense, toggleDensity } = useTableDensity();
  const { t, locale } = useUI();
  const densityLabel = locale === "fa" ? "ردیف‌های فشرده" : "Compact rows";
  const [compact, setCompact] = useState(false);
  const [open, setOpen] = useState(false);
  return (
    <RouteIconContext.Provider value={activeIcon(nav, pathname)}>
      <div data-density={dense ? "compact" : "comfortable"}
        data-compact={compact}
        className="workspace-grid grid min-h-dvh grid-cols-[auto_minmax(0,1fr)] grid-rows-[auto_1fr] lg:h-dvh lg:grid-rows-[auto_minmax(0,1fr)] lg:overflow-hidden"
      >
        <a
          href="#main"
          className="sr-only z-[60] rounded-control bg-surface px-4 py-2 text-sm font-medium shadow-pop focus:not-sr-only focus:fixed focus:start-4 focus:top-4"
        >
          {t("skipToContent")}
        </a>

        <header data-assistant={copilot ? "true" : undefined} className="workspace-header sticky top-0 z-40 col-span-2 col-start-1 row-start-1 grid h-16 grid-cols-subgrid border-b border-line lg:static lg:h-18">
          <div className="workspace-brand flex min-w-0 items-center gap-2 ps-2 sm:ps-4 lg:border-e lg:border-line lg:px-6">
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="lg:hidden" aria-label={t("openMenu")}>
                  <Menu />
                </Button>
              </SheetTrigger>
              <SheetContent
                side="start"
                className="bg-surface border-0 p-0"
                onEscapeKeyDown={(event) => {
                  // Radix listens in capture. Let the search field clear itself
                  // before Escape dismisses the entire navigation drawer.
                  const field = event.target;
                  if (field instanceof HTMLInputElement && field.type === "search" && field.value) {
                    event.preventDefault();
                  }
                }}
              >
                <SheetTitle className="sr-only">{navLabel}</SheetTitle>
                <SheetDescription className="sr-only">{t("navigation")}</SheetDescription>
                <nav aria-label={navLabel} className="flex-1 overflow-y-auto px-3 pb-5 pt-14">
                  {drawerBrand ? (
                    <div data-slot="drawer-brand" className="mb-3 flex min-w-0 items-center gap-3 border-b border-line px-3 pb-3 [&_p]:whitespace-normal [&_p]:[overflow-wrap:anywhere]">
                      {drawerBrand}
                    </div>
                  ) : null}
                  <NavList
                    sections={nav}
                    pathname={pathname}
                    Link={Link}
                    onNavigate={() => setOpen(false)}
                    copilot={copilot}
                  />
                </nav>
                {sidebarFooter ? <div className="border-t border-line p-4">{sidebarFooter}</div> : null}
              </SheetContent>
            </Sheet>
            <div className="flex min-w-0 items-center gap-3">{brand}</div>
          </div>
          <div className="workspace-tools flex min-w-0 items-center gap-2 ps-2 pe-3 sm:pe-6 lg:px-7">
            <Button
              variant="ghost"
              size="icon"
              className="hidden lg:inline-flex"
              aria-expanded={!compact}
              aria-controls="workspace-rail"
              aria-label={locale === "fa" ? "نمایش یا پنهان کردن فهرست" : "Toggle navigation"}
              onClick={() => setCompact(!compact)}
            >
              <PanelLeft aria-hidden className="rtl:rotate-180" />
            </Button>
            <div className="hidden min-w-0 flex-1 items-center gap-2 sm:flex">{topbarStart}</div>
            <div className="ms-auto flex items-center gap-1">
              {copilot ? <HeaderAssistant entry={copilot} /> : null}
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="table-density"
                title={densityLabel}
                aria-label={densityLabel}
                aria-pressed={dense}
                onClick={toggleDensity}
              >
                <Rows3 aria-hidden />
              </Button>
              {topbarEnd}
            </div>
          </div>
        </header>

        <aside
          id="workspace-rail"
          className="workspace-rail col-start-1 row-start-2 hidden min-h-0 flex-col border-e border-line bg-surface lg:flex"
        >
          <nav aria-label={navLabel} className="scrollbar-thin flex-1 overflow-y-auto px-4 pb-4 pt-6">
            <NavList sections={nav} pathname={pathname} Link={Link} copilot={copilot} />
          </nav>
          {sidebarFooter ? (
            <div className="mx-3 mb-2 shrink-0 rounded-xl border border-line bg-surface p-3.5">{sidebarFooter}</div>
          ) : null}
        </aside>

        <div className="workspace-scroll scrollbar-thin col-span-2 col-start-1 row-start-2 min-w-0 lg:col-span-1 lg:col-start-2 lg:overflow-y-auto">
          {banner}
          <main
            id="main"
            tabIndex={-1}
            className="motion-page mx-auto w-full max-w-7xl min-w-0 px-4 py-6 outline-none sm:px-6 lg:px-9 lg:py-9"
          >
            {children}
          </main>
        </div>
      </div>
    </RouteIconContext.Provider>
  );
}

export interface MobileTab {
  href: string;
  label: string;
  icon: ReactNode;
  exact?: boolean;
  badge?: number;
}

/**
 * Phone-first layout for portals people open from a chat app or SMS link (employee referral portal,
 * new-hire portal, branch-manager app): top bar + bottom tabs, safe-area aware, works at 360px.
 */
export function MobileShell({
  brand,
  tabs,
  pathname,
  linkComponent: Link = DefaultLink,
  actions,
  navLabel,
  children,
}: {
  brand: ReactNode;
  tabs: MobileTab[];
  pathname: string;
  linkComponent?: LinkComponent;
  actions?: ReactNode;
  navLabel: string;
  children: ReactNode;
}) {
  const { locale, t } = useUI();
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only z-[60] rounded-control bg-surface px-4 py-2 text-sm font-medium shadow-pop focus:not-sr-only focus:fixed focus:start-4 focus:top-4"
      >
        {t("skipToContent")}
      </a>
      <header className="glass sticky top-0 z-40 border-b border-line pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-14 max-w-2xl items-center gap-3 px-4">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">{brand}</div>
          <div className="flex items-center gap-1">{actions}</div>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-2xl flex-1 px-4 pt-5 pb-28 outline-none">
        {children}
      </main>
      <nav
        aria-label={navLabel}
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]"
      >
        <ul className="mx-auto flex max-w-2xl items-stretch justify-around px-2">
          {tabs.map((tab) => {
            const active = isActive(pathname, tab);
            return (
              <li key={tab.href} className="flex-1">
                <Link
                  href={tab.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex h-16 flex-col items-center justify-center gap-1 text-xs font-medium transition-colors",
                    "[&_svg]:size-6 [&_svg]:stroke-[1.75]",
                    active ? "text-product-fg" : "text-muted hover:text-fg",
                  )}
                >
                  <span className="relative">
                    {tab.icon}
                    {tab.badge ? (
                      <span className="absolute -end-2 -top-1.5 grid min-w-4 place-items-center rounded-full bg-red-copper-700 px-1 text-xs leading-4 text-white">
                        {localizeDigits(tab.badge, locale)}
                      </span>
                    ) : null}
                  </span>
                  <span className="truncate">{tab.label}</span>
                  {active ? <span aria-hidden className="absolute top-0 h-0.5 w-8 rounded-full bg-product" /> : null}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}

const WIDTH = { sm: "max-w-md", md: "max-w-xl", lg: "max-w-3xl" } as const;

/**
 * Public, unauthenticated pages (candidate apply, referral landing, signing links): one centred
 * column, the hiring company up top and a quiet "powered by" footer. Light by design (< 120 KB).
 */
export function PublicShell({
  header,
  footer,
  children,
  width = "md",
}: {
  header?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  width?: "sm" | "md" | "lg";
}) {
  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-clip">
      {header ? (
        <header className={cn("mx-auto flex w-full items-center justify-between gap-3 px-4 pt-6 pb-2", WIDTH[width])}>
          {header}
        </header>
      ) : null}
      <main id="main" className={cn("mx-auto w-full flex-1 px-4 py-4", WIDTH[width])}>
        {children}
      </main>
      {footer ? <footer className="px-4 py-6 text-center text-xs text-muted">{footer}</footer> : null}
    </div>
  );
}
