# Frontend Apps Pinned to Next.js 15 and Tailwind CSS 3 Instead of Next.js 16 and Tailwind 4

**Severity:** Medium
**Area:** Frontend
**Evidence:**
- [apps/web/package.json#L13](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/web/package.json#L13): `"next": "^15.1.0"`
- [apps/web/package.json#L25](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/web/package.json#L25): `"tailwindcss": "^3.4.16"`
- [apps/pages/package.json#L13](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/pages/package.json#L13): `"next": "^15.1.0"`
- [apps/pages/package.json#L25](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/pages/package.json#L25): `"tailwindcss": "^3.4.16"`
- [README.md#L23, L48](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/README.md#L23): README states Next.js 16 and Tailwind CSS 4
- [docs/rules/engineering-handbook.md#L238-L240](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/docs/rules/engineering-handbook.md#L238-L240): Handbook mandates Next.js 16 and Tailwind CSS 4

**Description:**
The Resana engineering handbook §3 and the project README declare Next.js 16 and Tailwind CSS 4 as the official frontend stack standards. However, both frontend applications (`apps/web` and `apps/pages`) are currently pinned to `next@^15.1.0` and `tailwindcss@^3.4.16` with PostCSS configuration.

**Impact:**
Diverges from the standardized Resana frontend platform stack, preventing adoption of Tailwind v4 CSS-first theming engine and Next.js 16 compiler improvements and performance optimizations.

**Remediation:**
Upgrade `apps/web` and `apps/pages` dependencies to Next.js 16 and migrate Tailwind CSS from v3 to v4 (updating CSS configurations and removing deprecated PostCSS plugins).

**Related:**
- [docs/rules/engineering-handbook.md §3, §7](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/docs/rules/engineering-handbook.md)
