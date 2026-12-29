# Deprecated .eslintignore and 14 Lint Warnings with Any Types

**Severity:** Low
**Area:** Frontend
**Evidence:**
- [.eslintignore](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/.eslintignore): File present while ESLint 9 uses flat config
- [apps/pages/app/[username]/components/ContactForm.tsx#L77](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/pages/app/[username]/components/ContactForm.tsx#L77): `Unexpected any`
- [apps/pages/app/[username]/page.tsx#L44, L47](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/pages/app/[username]/page.tsx#L44): `Unexpected any`
- [apps/web/app/page-builder/page.tsx#L84, L104, L127, L257](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/web/app/page-builder/page.tsx#L84): `Unexpected any`
- [apps/web/app/tailor/components/TailoringDesk.tsx#L62, L283](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/web/app/tailor/components/TailoringDesk.tsx#L62): `Unexpected any`

**Description:**
Running `npx eslint .` emits an `ESLintIgnoreWarning` because `.eslintignore` is unsupported under ESLint v9 flat config. Furthermore, 14 lint warnings are raised across `apps/pages` and `apps/web` due to unconstrained `any` types on component props, form handlers, and unused variables.

**Impact:**
Increases noise during lint runs and obscures type safety regressions in frontend forms and tailoring components.

**Remediation:**
Remove `.eslintignore` and define ignore patterns directly inside `eslint.config.mjs`. Replace explicit `any` usages with typed interfaces for form events and resume schemas.

**Related:**
- [docs/rules/engineering-handbook.md §7.7](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/docs/rules/engineering-handbook.md)
