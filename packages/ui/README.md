# @resana/ui

The Resana design system: tokens, RTL-first React components, Jalali date tools, charts and the brand
art of every Resana product. One package so that every product — and Resana Core — looks and behaves
like one family (Engineering Handbook §8).

> **Vendored copy.** Until `resana-ai/resana-ui` publishes to GitHub Packages, every product repository
> carries this package unchanged at `packages/ui` and consumes it as `"@resana/ui": "workspace:*"`.
> `VENDOR.json` pins the version and a SHA-256 of the tree; CI runs
> `node packages/ui/scripts/vendor-hash.mjs --check` so the three copies cannot drift.
> Changes are made upstream and re-vendored into all products together.

## Use it in a Next.js app

```css
/* src/styles/globals.css */
@import "tailwindcss";
@import "@resana/ui/styles.css"; /* tokens, base styles, utilities — also registers this package as a Tailwind source */
```

```tsx
// src/app/[locale]/layout.tsx
import "@resana/ui/fonts.css"; // Vazirmatn + Sora, self-hosted, unicode-range subsets
import { UIProvider } from "@resana/ui/provider";
import { Toaster } from "@resana/ui/toast";
import { themeScript } from "@resana/ui/theme";

<html lang={locale} dir={locale === "fa" ? "rtl" : "ltr"} data-product="moaref" data-theme={theme}>
  <head>
    <script dangerouslySetInnerHTML={{ __html: themeScript }} />
  </head>
  <body>
    <UIProvider locale={locale}>
      {children}
      <Toaster />
    </UIProvider>
  </body>
</html>;
```

```ts
// next.config.ts
const config = { transpilePackages: ["@resana/ui"] };
```

Import each component from its own entry point, as the handbook does:

```tsx
import { Button } from "@resana/ui/button";
import { ProductIcon } from "@resana/ui/product-icon";
import { DatePicker } from "@resana/ui/date-picker";
```

## Tokens

| Token (Tailwind)                                                        | Meaning                                                          |
| ----------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `bg-bg`, `bg-surface`, `bg-surface-2`, `bg-sunken`                      | page, card, hover/selected, wells — light and dark               |
| `text-fg`, `text-muted`, `border-line`, `border-line-strong`            | text and hairlines                                               |
| `text-accent`, `outline-ring`                                           | links (sky-700 light / sky dark) and the 2px sky focus ring      |
| `bg-product`, `bg-product-strong`, `text-product-fg`, `bg-product-soft` | the product's accent (`data-product` on `<html>`)                |
| `success`, `warning`, `danger`, `info`, `ai` (+ `-fg`, `-soft`)         | statuses; `ai` is violet                                         |
| `bg-flow`, `bg-flow-strong`, `bg-flow-soft`, `text-flow`, `border-flow` | the copper → blue flow, right → left in RTL                      |
| `rounded-card` (1.25rem), `rounded-control` (0.75rem)                   | the squircle family of the product icons                         |
| `shadow-card`                                                           | soft shadow in light mode, the sky glow in dark mode             |
| `num-latin`, `tabular`, `flip-rtl`, `glass`                             | codes/IBANs/phones, tabular digits, mirrored icons, frosted bars |

Product accents: **Fori** copper · **Moaref** violet · **Pazira** sky (all 17 products are mapped).
Tailwind's default palette is reset: only Resana colours exist.

## Components

| Group     | Entry points                                                                                                                                               |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Actions   | `button` (`primary` = flow gradient, `product`, `secondary`, `outline`, `ghost`, `danger`, `link`), `copy-button`                                          |
| Forms     | `input` (Input, Textarea, Label), `field`, `select`, `checkbox`, `switch`, `radio-group`, `segmented`, `date-picker` (Jalali), `otp-input`, `file-drop`    |
| Overlays  | `dialog` (+ ConfirmDialog), `sheet`, `dropdown-menu`, `popover`, `tooltip`, `toast`                                                                        |
| Display   | `card`, `badge`, `alert`, `avatar`, `table`, `stat`, `progress`, `steps`, `timeline`, `kanban`, `chart`, `skeleton`, `empty-state`, `separator`, `loading` |
| Layout    | `app-shell` (AppShell, MobileShell, PublicShell), `page-header`, `pagination`, `theme`, `locale-switcher`, `product-switcher`, `provider`                  |
| Brand     | `product-icon` (ProductIcon, ProductLogo, AnimatedMark — server-rendered), `product-mark`, `brand` (product registry)                                      |
| Utilities | `cn`, `format` (Persian digits, Toman, Jalali dates, relative time), `jalali`                                                                              |

`ProductIcon` and `ProductLogo` carry each product's full SVG art, so render them in Server
Components and pass them to client components as props (`AppShell brand={…}`); client components use
the small `ProductMark`.

## Develop

```bash
pnpm install
pnpm test            # Vitest + Testing Library (coverage gate 80%)
pnpm lint && pnpm typecheck
pnpm storybook       # every story in fa/en × light/dark × product accent, with the a11y addon
node scripts/build-brand.mjs   # regenerate src/brand/generated from brand/
node scripts/vendor-hash.mjs   # refresh VENDOR.json after a release
```

## Licence

Code: Apache-2.0. The Resana name, logos and product marks in `brand/` are trademarks of Resana AI.
Vazirmatn and Sora are SIL OFL fonts. Logo typefaces (Kalameh, Didar, IRANSansX) are never shipped:
logos are vector paths.
