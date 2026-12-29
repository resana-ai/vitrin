# Changelog

## 3.4.0 (2026-11-13)

### Additions

- `AiDraftFor`: "Draft with AI" for one field of the form it sits in. It reads the form's other
  filled fields as context (never hidden fields, passwords or files), writes the draft into
  the field within its `maxLength`, and works in forms rendered on the server.
- `AiDraftButton` takes its context as a value or as a function called when the button is used.

## 3.3.3 (2026-11-13)

### Fixes

- `CopilotDock` takes `owner`: the chat kept for the browser tab is keyed to the signed-in
  person, and opening the dock forgets any chat saved for somebody else in the same tab.

## 3.3.2 (2026-11-13)

### Fixes

- `CopilotDock`: a page summary written without a model is not shown as a brief or an answer;
  the dock says AI is not available and offers another try.

## 3.3.1 (2026-11-13)

### Changes

- `CopilotDock` lays a table in an answer out as a table, takes `mode="page"` (it answers from
  the page itself where there is no Copilot to run) and `launcher="always"` (the launcher stays
  on a desktop too).
- The AI tests no longer need `@testing-library/user-event`.

## 3.3.0 (2026-11-13)

### Additions

- `@resana/ui/ai`: the AI parts of a page. `CopilotDock` is Resana Copilot beside the work: a chat
  that knows the page, shows each step, and waits for a yes before anything that changes
  something. `AiInsight` reads what a page shows (a summary, next steps, a verdict), `AiExplain`
  explains a chart from its own numbers, `AiDraftButton` writes a first draft into a form, and
  `AiSort` with `AiTag` sorts a list with the classifier and shows each row's label and why. All
  of them stay out of the way when AI is not there, and an answer written without a model says so.
- `AppShell`: the Copilot entry takes `onOpen`, so it opens the dock in place and stays a link.

## 3.2.0 (2026-11-13)

### Additions

- Motion, off under "reduce motion": `motion-page` (a page's blocks rise in order), `motion-list`,
  `motion-bar` (bars and meters grow from their baseline, with the reading direction), a count-up
  for whole numbers in `Stat`, a press on every `Button`, and a slow drift in the frame's glow.
- `Illustration`: ten small animated scenes in ink and the product's accent (calendar, inbox,
  search, people, document, chart, plane, shield, spark, error). `EmptyState` takes `art`.
- `IconTile`: a glyph on a lit block of the product's colour, in three sizes, solid or soft, with
  an `ai` tone on the flow gradient. `Stat` icons, the active entry of the navigation and the
  page's own icon beside a `PageHeader` title use it (`RouteTile`).
- `AppShell` takes `copilot` (Resana Copilot as the first entry of the navigation) and `banner`
  (a strip under the top bar). `ai-ring` and `ai-spark` mark Copilot's surfaces.
- `Button`: `primary` is lit from above with a glow and a sheen on hover; `outline` lifts; a new
  `ai` variant carries the moving flow in tones dark enough for white text.

## 3.1.0 (2026-11-13)

### Changes

- `AppShell` is a frame and a sheet. On desktop the navigation sits on a deep tone of the product's
  own hue and the work area is a rounded sheet set into it that scrolls on its own; on a phone the
  sheet is the page and the drawer takes the frame's colour. Props are unchanged.
- New tokens `--frame`, `--frame-glow` and `--chrome-*`, set per product, with the utilities
  `app-frame`, `app-sheet`, `chrome-scope` (neutral tokens resolve to their on-frame values inside
  it) and `eyebrow` (small tracked capitals; plain in Persian).
- Pazira has its own teal accent instead of sharing sky with Kadr. Moaref and Fori take their
  accent for links and focus rings too.
- `Stat` sets its label as an eyebrow and its value large; a grid made only of stats, bare or
  wrapped in links, renders as one ruled ledger.
- `Badge` is a squarer tag.

## 3.0.5 (2026-11-06)

### Additions

- `CardTitle` takes `as` (`h2`, `h3` or `h4`, `h3` by default), so a card right under a page's `h1`
  titles itself `h2` and the page's heading outline does not skip a level.

## 3.0.4 (2026-10-22)

### Fixes

- The count on a `MobileShell` bottom tab is written in the reader's digits ("۳" in Persian); it
  showed Latin digits in every locale.

## 3.0.3 (2026-10-22)

### Fixes

- `Progress` names its bar for screen readers: by its visible `label`, or by a new `aria-label`
  prop when there is none.
- The toast region is announced in the reader's language ("اعلان‌ها (F8)" / "Notifications (F8)"),
  and each toast as a notification (it was labelled "close").

## 3.0.2 (2026-10-22)

### Fixes

- Text on tinted backgrounds passes WCAG AA (4.5:1) on every surface, not only on white cards:
  `--success-fg`, `--warning-fg` and `--danger-fg` and the copper and red-copper product accents
  move to new `-800` shades (`green-800`, `copper-800`, `red-copper-800`). Badges on the page
  background or `surface-2` were down to 3.9:1.
- A contrast test computes every tone, product accent, white label and muted text against each
  surface from the tokens in `styles.css`, in light and dark.

## 3.0.1 (2026-10-22)

### Fixes

- Content scrolled or focused into view no longer hides under the sticky shell header or the portal
  tab bar (`scroll-padding-block` on `html`; WCAG 2.2 SC 2.4.11 Focus Not Obscured).

## 3.0.0 (2026-10-22)

First release shared by the hire products (Moaref, Pazira, Fori).

### Features

- Tailwind CSS 4 tokens from the Resana palette: semantic light/dark surfaces, status colours, per-product
  accents (`data-product`), the copper → blue flow (`bg-flow`, `bg-flow-strong`, `text-flow`, `border-flow`)
  that runs with the reading direction.
- Persian-first typography: self-hosted Vazirmatn and Sora (variable, unicode-range subsets), body
  line-height 1.9 in Persian, no letter-spacing in Persian, Persian digits helpers.
- RTL-first components on Radix UI: Button, Input, Textarea, Field, Select, NativeSelect, Checkbox,
  Switch, RadioGroup, Segmented, Dialog, ConfirmDialog, Sheet, DropdownMenu, Popover, Tooltip, Tabs,
  Toast, Table, Card, Badge, Alert, Avatar, Skeleton, EmptyState, PageHeader, Stat, Progress,
  ProgressRing, Steps, Timeline, Kanban, LoadMore, CursorPager, CopyButton, OtpInput, FileDrop.
- Jalali calendar maths (validated against ICU for every day 2019–2031) and a keyboard-operable Jalali
  DatePicker with Saturday-first weeks, Friday and holiday marking.
- Charts without dependencies: BarList, Funnel, ColumnChart, Donut, Sparkline — each with an
  accessible data table.
- Brand: ProductIcon, ProductMark, ProductLogo and AnimatedMark generated from `brand/` for all 17
  products and Resana; ProductSwitcher launcher.
- Shells: AppShell (consoles), MobileShell (portals opened from chat apps and SMS), PublicShell
  (candidate-facing pages); ThemeToggle with a no-flash script; LocaleSwitcher.
