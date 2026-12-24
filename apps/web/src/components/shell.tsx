"use client";

import { FeatureMenu } from "@/components/feature-menu";
import type { copilotContext } from "@/lib/copilot";
import { AssistantLauncher, launcherHref, useAssistantLauncher } from "./assistant-launcher";
import { AppShell, type NavSection } from "@resana/ui/app-shell";
import { Avatar } from "@resana/ui/avatar";
import { Button } from "@resana/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@resana/ui/dropdown-menu";
import { LocaleSwitcher } from "@resana/ui/locale-switcher";
import { ThemeToggle } from "@resana/ui/theme";
import {
  FileDown,
  FileInput,
  FileText,
  Globe,
  LifeBuoy,
  ListChecks,
  LogOut,
  Mail,
  ScanSearch,
  Share2,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import type { ComponentProps, ReactNode } from "react";
import {
  CommandField,
  CommandPalette,
  copilotLabel,
} from "@/components/command-palette";
import { KeepSession } from "@/components/keep-session";
import { Link, usePathname, useRouter } from "@/i18n/navigation";

function ShellLink({ href, ...props }: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) {
  return <Link href={href as ComponentProps<typeof Link>["href"]} {...props} />;
}

/** One shell for everyone who writes a résumé, and for staff; the staff part appears by what the person may do. */
export function Shell({
  brand,
  drawerBrand,
  userName,
  staff,
  copilot = null,
  copilotBase = null,
  children,
}: {
  brand: ReactNode;
  drawerBrand?: ReactNode;
  userName: string;
  /** Vitrin staff: support requests and reported pages. */
  staff: boolean;
  /** Core's copilot when Vitrin runs with Resana Core; the command menu then also asks Resana Copilot. */
  copilot?: ReturnType<typeof copilotContext>;
  copilotBase?: string | null;
  children: ReactNode;
}) {
  const t = useTranslations("shell");
  const locale = useLocale();
  const pathname = usePathname();
  const assistant = useAssistantLauncher(copilot?.org);
  const entry = copilot ?? (copilotBase ? { url: copilotBase, signedIn: true } : null);
  const router = useRouter();
  const nav: NavSection[] = [
    {
      title: t("write"),
      items: [
        { href: "/resumes", label: t("resumes"), icon: <FileText /> },
        { href: "/import", label: t("import"), icon: <FileInput /> },
        { href: "/facts", label: t("facts"), icon: <ListChecks /> },
      ],
    },
    {
      title: t("apply"),
      items: [
        { href: "/tailor", label: t("tailor"), icon: <ScanSearch /> },
        { href: "/letters", label: t("letters"), icon: <Mail /> },
      ],
    },
    {
      title: t("send"),
      items: [
        { href: "/exports", label: t("exports"), icon: <FileDown /> },
        { href: "/shares", label: t("shares"), icon: <Share2 /> },
        { href: "/page", label: t("page"), icon: <Globe /> },
      ],
    },
    {
      title: t("mine"),
      items: [
        { href: "/account", label: t("account"), icon: <UserRound /> },
        { href: "/support", label: t("support"), icon: <LifeBuoy /> },
      ],
    },
  ];
  if (staff) nav.push({ title: t("staff"), items: [{ href: "/console", label: t("console"), icon: <ShieldCheck /> }] });
  const pages = nav.flatMap((section) => section.items.map((item) => ({ href: item.href, label: item.label })));
  return (
    <>
      <KeepSession />
      <AppShell
        brand={brand}
        drawerBrand={drawerBrand}
        nav={nav}
        pathname={pathname}
        linkComponent={ShellLink}
        navLabel={t("navigation")}
        topbarStart={<CommandField locale={locale} copilot={Boolean(copilot)} product="vitrin" pathname={pathname} />}
        copilot={
          entry
            ? {
                href: launcherHref(entry, locale, pathname),
                label: copilotLabel(locale),
                onOpen: assistant.open,
              }
            : undefined
        }
        topbarEnd={
          <>
            <CommandField locale={locale} copilot={Boolean(copilot)} compact />
            <FeatureMenu />
            <LocaleSwitcher
              options={[
                { locale: "fa", href: pathname === "/" ? "/" : pathname },
                { locale: "en", href: `/en${pathname === "/" ? "" : pathname}` },
              ]}
            />
            <ThemeToggle />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon">
                  <span className="sr-only">{t("account")}</span>
                  <span aria-hidden>
                    <Avatar name={userName} size="sm" />
                  </span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent collisionPadding={8} className="max-w-[min(22rem,calc(100vw-1.5rem))]">
                <DropdownMenuLabel dir="auto" className="whitespace-normal wrap-anywhere">{userName}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <form action="/api/auth/logout" method="post">
                  <DropdownMenuItem asChild>
                    <button type="submit" className="min-h-[44px] w-full">
                      <LogOut /> {t("signOut")}
                    </button>
                  </DropdownMenuItem>
                </form>
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        }
      >
        {children}
      </AppShell>
      {entry ? <AssistantLauncher {...assistant} context={entry} locale={locale} pathname={pathname} /> : null}
      <CommandPalette
        url={copilot?.url ?? null}
        org={copilot?.org ?? null}
        product="vitrin"
        pathname={pathname}
        locale={locale}
        links={pages}
        onNavigate={(href) => router.push(href as Parameters<typeof router.push>[0])}
      />
    </>
  );
}
