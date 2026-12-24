"use client";

import { BookOpenText, ChevronDown, ChevronRight, CodeXml, LayoutGrid, LibraryBig, Plug, Sparkles } from "lucide-react";
import { useLocale } from "next-intl";
import { Button } from "@resana/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@resana/ui/dropdown-menu";
import { Link } from "@/i18n/navigation";
import { features } from "@/lib/features";
import { chapters } from "./feature-chapters";

export function FeatureMenu() {
  const fa = useLocale() === "fa";
  const lang = fa ? "fa" : "en";
  const label = fa ? "امکانات" : "Features";
  const docs = fa ? "راهنما" : "Guides";
  const shortcuts = fa ? "دسترسی سریع" : "Quick access";
  const handbook = fa ? "راهنمای گام‌به‌گام" : "Step-by-step guides";
  const reference = "/reference/index.html?lang=" + lang;
  const links = features(fa);
  const workflow = { Icon: Sparkles, title: fa ? "کارهای دستیار" : "AI workflows", url: reference + "&section=workflows" };
  const integrations = { Icon: Plug, title: fa ? "اتصال‌ها" : "Integrations", url: reference + "&section=events" };
  const resources = [
    { Icon: LibraryBig, title: fa ? "همهٔ راهنماها" : "All feature guides", url: reference + "&section=handbook" },
    workflow,
    integrations,
    { Icon: CodeXml, title: fa ? "راهنمای API" : "Developer API", url: reference + "&section=api" },
  ];
  return (
    <div className="flex items-center gap-2">
      <DropdownMenu modal={false} dir={fa ? "rtl" : "ltr"}>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="sm" aria-label={label} className="feature-menu-trigger">
            <LayoutGrid aria-hidden />
            <span className="hidden lg:inline">{label}</span>
            <ChevronDown aria-hidden className="hidden lg:inline" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="start"
          aria-label={label}
          collisionPadding={12}
          className="overscroll-contain rounded-xl p-2"
          style={{
            width: "min(40rem, calc(100vw - 24px))",
            maxHeight: "min(80dvh, var(--radix-dropdown-menu-content-available-height, 80dvh))",
            overflowY: "auto",
          }}
        >
          <div className="grid min-w-0 gap-2 sm:grid-cols-[minmax(0,4fr)_minmax(0,5fr)]">
            <div className="min-w-0 p-1">
              <DropdownMenuGroup aria-label={shortcuts}>
                <DropdownMenuLabel className="font-semibold">{shortcuts}</DropdownMenuLabel>
                {links.map(({ href, Icon, label: item }) => (
                  <DropdownMenuItem key={href} textValue={item} asChild>
                    <Link href={href} className="min-h-11 cursor-pointer">
                      <Icon aria-hidden />
                      {item}
                    </Link>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuGroup>
              <DropdownMenuSeparator className="my-2" />
              <DropdownMenuGroup aria-label={docs}>
                <DropdownMenuLabel className="font-semibold">{docs}</DropdownMenuLabel>
                <DropdownMenuItem asChild>
                  <Link href="/docs" className="min-h-11 cursor-pointer">
                    <BookOpenText aria-hidden />
                    {fa ? "شروع کار" : "Getting started"}
                  </Link>
                </DropdownMenuItem>
                {resources.map(({ Icon, title, url }) => (
                  <DropdownMenuItem key={url} textValue={title} asChild>
                    <a href={url} className="min-h-11 cursor-pointer">
                      <Icon aria-hidden />
                      {title}
                    </a>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuGroup>
            </div>
            <DropdownMenuGroup
              aria-label={handbook}
              className="min-w-0 border-t border-line p-1 sm:border-s sm:border-t-0 sm:ps-2"
            >
              <DropdownMenuLabel className="font-semibold">{handbook}</DropdownMenuLabel>
              {chapters.map((chapter, index) => (
                <DropdownMenuItem key={chapter.id} textValue={chapter[lang]} asChild>
                  <a
                    href={reference + "&section=handbook&item=" + encodeURIComponent(chapter.id)}
                    className="min-h-11 cursor-pointer sm:min-h-10"
                  >
                    <span className="w-5 shrink-0 text-xs text-muted tabular-nums" aria-hidden>
                      {(index + 1).toLocaleString(lang, { minimumIntegerDigits: 2 })}
                    </span>
                    <span className="grow">{chapter[lang]}</span>
                    <ChevronRight className="rtl:rotate-180" aria-hidden />
                  </a>
                </DropdownMenuItem>
              ))}
            </DropdownMenuGroup>
          </div>
        </DropdownMenuContent>
      </DropdownMenu>
      <div className="hidden items-center gap-4 whitespace-nowrap text-sm font-medium xl:inline-flex">
        {[workflow, integrations].map(({ Icon, title, url }) => (
          <a key={url} href={url} className="inline-flex items-center gap-1.5 underline-offset-4 hover:underline">
            <Icon aria-hidden className="size-4 text-muted" />
            {title}
          </a>
        ))}
      </div>
      <Link href="/docs" className="hidden items-center gap-1.5 px-2 text-sm font-medium underline-offset-4 hover:underline xl:inline-flex">
        <BookOpenText aria-hidden className="size-4 text-muted" />
        {docs}
      </Link>
    </div>
  );
}
