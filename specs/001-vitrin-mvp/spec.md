# Vitrin (ویترین) — Your Professional Showcase

> "A résumé that gets seen."

| | |
|---|---|
| Side | Job Seeker |
| Users | Anyone who needs a résumé or professional page: job seekers, students and fresh graduates, freelancers, Iranian professionals who need an English résumé for remote or international work |
| Domains | `vitrin.resana.ai` (editor) · `vitrin.resana.ai/<username>` (public page) — placeholder |
| Repository | [`resana-ai/vitrin`](https://github.com/resana-ai/vitrin) |
| Namespace | `vitrin` |
| Wave | 1 |
| Revenue model | Freemium: one bilingual résumé, ATS templates and a basic page for free · "Vitrin Pro" subscription · tailoring credit pack · USD pricing for international payments |

> **Compliance note.** This document is a product specification for `resana-ai/vitrin`. It is bound by and subordinate to [`engineering-handbook.md`](engineering-handbook.md). Where the two disagree, the handbook wins. In particular: **the backend of every service is Python 3.14 + FastAPI** (handbook §3, §6), the frontend is Next.js 16 + React 19 + TypeScript 7 + Tailwind CSS 4 (handbook §7), and all infrastructure, CI/CD, security, testing, and observability requirements of the handbook apply unchanged.

---

## 1. Why It Stands on Its Own

**The real problem.** A résumé is a job seeker's first and sometimes only chance, but building one in Iran has specific problems:

- **Two résumés, two rule sets.** Domestic employers usually want a Persian résumé; foreign companies or remote work want an English one with different rules (Gregorian dates, no photo or marital status, standard job titles). Maintaining two Word files means two inconsistent versions.
- **Broken Persian typography.** In Word and ready-made templates, text direction and numbers get scrambled, the ZWNJ (نیم‌فاصله) is lost, Latin terms like "Go" and "React" jump around inside Persian sentences, and the resulting PDF sometimes has no machine-readable text.
- **ATS cannot read the résumé.** Two-column layouts, tables and icons make text unintelligible to Applicant Tracking Systems.
- **Weak bullets and time-consuming tailoring.** Most résumés are lists of duties rather than achievements; tailoring for each posting takes hours, and general-purpose chatbots sometimes invent experience that does not exist.
- **Where the portfolio lives.** Designers and developers want a link to put in their Telegram bio and LinkedIn that shows résumé, projects and GitHub in one place.

**What Vitrin does.** From the user's own facts (previous résumé, LinkedIn export file, GitHub), it builds a structured, bilingual "master résumé," analyzes and scores it, rewrites and translates bullets, produces a tailored version and cover letter for each posting — **strictly from confirmed facts** — and outputs correctly typed Persian and English PDFs/DOCX files plus a public professional page.

**A user story — with Vitrin and a Resana account only**

1. Ali is a backend developer with five years of experience in Isfahan. He wants to apply both to Tehran companies and for remote work. His résumé is a two-column Persian Word file from three years ago.
2. He signs in to `vitrin.resana.ai` with "Sign in with Resana," uploads the Word file, connects GitHub and picks four notable repositories, and uploads the LinkedIn data-export ZIP he downloaded himself from LinkedIn settings.
3. Vitrin builds the master résumé in under a minute and shows two conflicts: one job's start date differs between Word and LinkedIn. Ali picks the correct one.
4. Analysis: 58 out of 100 with reasons — the two-column layout is unreadable for ATS, 11 of 14 bullets have no measurable result, the skills section is scattered, two dates are inconsistent.
5. For each weak bullet a rewrite is proposed, and where a number is needed Vitrin **asks** ("How much did API response time decrease after the optimization?") instead of inventing one. Ali enters real numbers for five bullets; the score rises to 84.
6. An English version is produced with consistent technical terms, official English university names and Gregorian dates; Ali corrects two sentences.
7. He pastes the text of a remote job posting: Vitrin shows he meets 9 of 12 requirements, reorders bullets and the summary for this posting, and asks "Have you worked with Kubernetes?" (not in his records). Ali says no, so it is not added. A short English cover letter is also generated.
8. He gets an ATS-friendly English PDF and a Persian PDF with correct typography, publishes `vitrin.resana.ai/ali-rezaei` with four GitHub projects, and puts the link in his Telegram bio and LinkedIn. The following week the page shows 41 views.

**International comparisons and how we differ**

| Example | What it does | How Vitrin differs |
|---|---|---|
| Teal | Résumé builder with job tailoring and a job-search tracker | Persian/English bilingual from one source; Persian typography; fact-lock on tailoring |
| Kickresume | AI résumé and cover letter, designed templates, personal website | Output that works in Persian Word and with ATS; GitHub import with repo analysis |
| Rezi | ATS-focused résumé builder with a résumé score | Score with reasons and questions for real numbers; re-parse the exported PDF with a parser |
| General chatbots | Writing résumé text from a prompt | Structure, versioning, template, output, page; and it does not add what the user did not say |
| Word and Canva templates | Ready-made design | Structured data, ATS, bilingual, tailoring for postings |

**What is different for Iran**

- Persian and English résumés from one data source; changing one flags the corresponding text in the other as "translation needs review."
- Correct Persian typography: RTL, ZWNJ, Persian digits, Jalali dates, bidi isolation for Latin words, **Vazirmatn** font.
- Local vs. international rule: photo, date of birth, marital status and military-service status are **optional** in the Persian résumé and are hidden by default in the English version — with an explanation of why.
- Official English names of Iranian universities and companies and consistent transliteration of names.
- Toman payments and in-country hosting; a page that opens fast in Iran and shows correct link previews in Telegram.

---

## 2. Users and Primary Scenarios

| Persona | Situation | What they want |
|---|---|---|
| Ali — mid-level developer | Isfahan; domestic and remote applications | Bilingual résumé, GitHub projects in the résumé, fast tailoring for each posting |
| Sara — fresh graduate | BA in Management, Tehran | First professional résumé from scratch, with guidance |
| Nima — freelance designer | Mashhad | Portfolio page with a short link and view stats |
| Maryam — senior finance manager | Tehran, 15 years of experience | Compact two-page résumé and an English version for international companies |

**Scenario 1 — Import from a previous résumé**
1. Upload PDF, DOCX or an image of the résumé → virus scan (`files`) → parse (`documents`) with per-field confidence.
2. "Fact cards" (employment, education, skills, projects) each with a source; low-confidence items are flagged yellow.
3. User confirms or corrects → master résumé v1. Acceptance: p95 under 60 seconds from upload to card display.

**Scenario 2 — From scratch via conversation (Sara)**
1. "Résumé from scratch" → step-by-step questions (education, course projects, internships, skills) with examples.
2. Vitrin builds bullets from the answers, and each bullet references the user's answer → single-column ATS template → PDF.

**Scenario 3 — Analysis, rewriting and translation**
1. "Analyze" → overall score and six axes (ATS readability, impact and numbers, completeness, consistency, length, language quality) with clickable findings.
2. "Rewrite" on a bullet → two options + a question for a real number → one-click accept (diff).
3. "Translate to English" → translated text labeled "machine translation — review" until the user confirms.

**Scenario 4 — Tailor for a posting and cover letter**
1. Paste the posting text (or a Jaryan job ID if connected) → extract requirements with `skills`.
2. Coverage report: "have," "maybe — confirm," "missing" (display only; never added).
3. Tailored version as a diff against the master résumé + cover letter → export.

**Scenario 5 — Professional page and share link**
1. Choose username, sections and portfolio (image, link, GitHub repo card) → fa/en preview.
2. "Publish" → `vitrin.resana.ai/<username>` with correct Telegram and LinkedIn previews; share résumé links with expiry and revocable download.

---

## 3. Features

### MVP

- Structured, bilingual master résumé (versioned `resume.v1` schema), version history and restore, derived tailored variants.
- Import from previous résumé (PDF/DOCX/image), LinkedIn export file, and GitHub (selected repositories only).
- **Fact Ledger**: every fact with source and confirmation status.
- Analysis and score, bullet rewriting, fa↔en translation, tailoring for postings, cover letter — all under fact lock.
- 6 single-column ATS templates + 2 designed templates labeled "not recommended for ATS"; PDF and DOCX output.
- Public bilingual professional page with portfolio, view stats and a contact form (Vitrin inbox); résumé share links.
- MCP with seven README tools (→ §6); plans from `billing`.
- **Trustworthy editor:** autosave with conflict-merge view, short offline editing, version naming and comparison, undo, 30-day trash, Persian orthography normalization, Jalali/Gregorian dates.
- **Faster input:** paste résumé text, bulk-confirm high-confidence facts, refresh GitHub projects; personal glossary for official English names of companies, universities and the user's own name.
- **More complete output:** TXT for application forms, A4 or Letter paper, résumé + cover letter bundle, and export history.
- **Page and inbox:** page QR, inbox with spam folder and sender blocking, new-message notification from `comms`.
- **Account and data:** settings, quota and payment from `billing`, full data export and deletion; operator tools for abuse reporting, page suspension and reserved names.

### After MVP

- Sync with the Resana profile (`profiles`): field-by-field diff pull and push with consent.
- Personal domain for the page; more templates; academic CV for academic applications; Europass-style template.
- Tavan and Tik badges on the page; mentor résumé review with comments.
- "Which version got a response?" once the user records the application outcome or connects the Jaryan tracker.
- One-shot sign-in from the Resana profile with a Grant; automatic removal of a revoked Tavan or Tik badge from the page.

### Out of Scope

- Creating any employment, degree, number or skill the user did not enter or confirm.
- Scraping LinkedIn profiles or any automation on LinkedIn; reading anyone's GitHub other than the user's own.
- Applying (Jooya), job search (Jaryan), issuing certificates or badges (Tavan, Tik).
- Editing or "beautifying" a photo.
- User-supplied JavaScript, HTML or CSS on the public page; domain resale.
- Public directory or search of pages for employers (talent search is Resana Core's and Ahanroba's job); Vitrin has no user directory.

### Feature Details

Each row is an implementable rule. Numbers match "Quotas and Limits" at the end of this section and §12. The common rule of all AI features: only `confirmed` facts from the Fact Ledger, fact lock before display, and no change without user acceptance.

#### Master Résumé, Versions and Editor

| Feature | Behavior and rules | Phase |
|---|---|---|
| Master résumé | Free: one bilingual `master` résumé; Pro: up to 5 (e.g. for two career tracks). Sections: header and contact, summary, employment, education, skills, projects, certificates, languages, awards, publications, volunteer activity and custom sections; order and visibility per section per language are configurable. | MVP |
| Derived variant | Each tailoring creates a `variant` with `parent_id`; changes to facts in the master appear in derived variants as a "update?" suggestion and are never applied automatically. | MVP |
| Autosave and concurrency | JSON Patch after 1.5s typing pause, with `If-Match`; stale version (`412`) → field-by-field merge view; same résumé open in two tabs triggers a warning. | MVP |
| Short offline editing | On network loss, changes queue in IndexedDB ("unsaved — waiting for network") and flush when back online; AI and export are disabled until then. | MVP |
| Version history | Snapshot on explicit save, before each AI change, and every 10 minutes of active editing; version naming ("sent to company X"), diff two versions, and restore (which itself creates a new version). Free: last 20 snapshots; Pro: all up to 2 years; a named version and the base version of any export are never deleted. | MVP |
| Undo | undo/redo up to 50 steps in the editor; revert any accepted AI suggestion in one click (snapshot taken before AI). | MVP |
| Copy, archive, delete | Copy résumé, archive, soft delete with a 30-day trash. | MVP |
| Persian orthography normalization | "ي/ك" → "ی/ک" and digits (Persian in fa, Latin in en) are silently unified; missing ZWNJ ("می شود" → "می‌شود"), guillemets «» and double spaces are only suggested; Latin words inside Persian text are wrapped with `<bdi>`. | MVP |
| Dates | Enter in Jalali or Gregorian with month precision ("مهر ۱۴۰۲" or "Oct 2023"); stored as Gregorian `YYYY-MM`; shown Jalali in fa and Gregorian in en; "present" for current role; warning when end precedes start. | MVP |
| Length guidance | Live page count with the selected template; advice of 1 page up to 5 years of experience and 2 pages beyond (guide, not limit). | MVP |
| Mobile | Section-by-section editing in single-column view, full-screen preview, accept/reject suggestions by swipe. | MVP |
| Accessibility | WCAG 2.2 AA; full keyboard editing, section reorder via shortcut, Persian screen-reader labels; per-field direction (RTL/LTR) automatic from its language. | MVP |

#### Data Input

| Feature | Behavior and rules | Phase |
|---|---|---|
| Previous résumé | PDF, DOCX, JPG or PNG up to 10 MB and 10 pages; virus scan in `files`, parse in `documents` (OCR for image and scanned PDF); encrypted PDF → `file-encrypted` with guidance; on parse failure, extracted text is shown next to a manual entry form. | MVP |
| Paste text | Résumé text from anywhere (up to 20,000 characters) → same fact-card flow. | MVP |
| LinkedIn export file | ZIP up to 50 MB; only professional files are read and the ZIP is deleted within at most 24 hours (→ §4). | MVP |
| GitHub | User's own repo list from the `integrations` connection; select up to 20 repos per import; private repo only with explicit opt-in and only with the self-hosted model; "refresh projects" re-reads stats and README (only while the connection is live). | MVP |
| Fact cards | Each fact has a source, confidence and page reference; yellow for confidence below 0.75; "confirm all confident items" only for confidence ≥ 0.9; conflicts (two sources, two dates) are resolved only by user choice. | MVP |
| Discard | "Discard this import" deletes the file and its extraction; confirmed facts remain. | MVP |
| Resana profile | One-shot import from `profiles` with a Grant. | After MVP |

#### Fact Ledger

| Feature | Behavior and rules | Phase |
|---|---|---|
| Fact | Types `employment`, `education`, `project`, `skill`, `metric`, `certificate`, `language`, `award`; each fact has provenance, evidence (repo link, certificate link or file) and status `confirmed`/`pending`/`rejected`; only `confirmed` reaches AI. | MVP |
| Numeric fact | `metric` with value, unit, time range and context ("API response time from 800 to 200 ms, 1402"); from a user answer to a question or manual entry. | MVP |
| Edit impact | Editing a fact marks the sentences referencing it across all résumés, letters and the page as "needs review"; deleting a fact causes those sentences to be omitted from the next export until the user decides. | MVP |
| Usages | "Where is this fact used?" with a list of résumés, letters and page. | MVP |
| "I did not say this" | On any AI sentence: the sentence is removed, the suggestion is rejected, and only the finding code (no personal text) is logged for quality review. | MVP |
| Export | The Fact Ledger is part of the full data export as JSON. | MVP |

#### Analysis and Score

| Feature | Behavior and rules | Phase |
|---|---|---|
| Analysis | Score 0–100 with six axes (ATS readability, impact and numbers, completeness, consistency, length, language quality); rubric version is recorded and scores from two rubrics are not compared. Free: 3 analyses per month; Pro: unlimited. | MVP |
| Deterministic checks | Contact info, ATS layout, length, inconsistent dates, bullets without a verb or result, word repetition, fa/en spelling errors, ZWNJ, mixed digits, photo and date of birth in the en version (suggest removal with reason). | MVP |
| Fairness | No scoring on university name, gender, age or name; employment gaps (e.g. military service or family care) are not penalized and only a neutral one-line explanation is suggested if the user wants one. | MVP |
| Job-relative analysis | With `target_job`: requirement coverage and missing keywords — only those backed by the Fact Ledger. | MVP |
| Findings | Each finding has a `code`, severity (`high`/`medium`/`low`), path and fix; click → jump to that section; re-analysis shows the score change. | MVP |

#### Rewrite, Translation and Glossary

| Feature | Behavior and rules | Phase |
|---|---|---|
| Bullet rewrite | Two options + a question for a real number; tone (formal/plain) and length (shorter/longer); diff and accept, reject or edit; each option carries `fact_refs`. | MVP |
| Bulk rewrite | "All weak bullets in this section" up to 20 bullets per task; each bullet accepted or rejected separately. | MVP |
| Translation | A bullet, a section or the whole résumé fa↔en; labeled "machine translation — review" until confirmed; changing one side marks the other `needs_review`. | MVP |
| Personal glossary | Official English names of companies and universities, transliteration of the user's own name and terms; system defaults (e.g. "دانشگاه صنعتی شریف" → "Sharif University of Technology") plus user corrections applied to all translations. | MVP |
| Quota | Free: 10 rewrite/translate units per month (each bullet or section = one unit; whole-résumé translation = 5 units); Pro: unlimited with fair use. | MVP |

#### Tailoring and Cover Letter

| Feature | Behavior and rules | Phase |
|---|---|---|
| Job input | Pasted text (up to 15,000 characters), public URL with `JobPosting` allowed in robots.txt (server-side fetch with SSRF protection, 10-second timeout, max 2 MB), or a Jaryan job ID (if enabled); the result is a `JobSnapshot` with "must" and "nice" requirements. | MVP |
| Coverage report | "Have," "maybe — confirm," and "missing" for each requirement; "missing" is display-only and has a real path ("if you have a project with this tool, add it to the Fact Ledger"). | MVP |
| Mode | `conservative` (order, bullet selection and summary only) or `balanced` (bullet rewrites using posting vocabulary, only with confirmed facts). | MVP |
| Tailored version | Diff against the master résumé with per-section acceptance; default name "posting title · employer"; the job snapshot is kept next to the version. | MVP |
| Cover letter | Language, tone (formal/friendly), length (short ≈ 150 words or standard 250–350), addressee; references at least two specific requirements; no placeholders; PDF/DOCX output in the same template family. | MVP |
| Quota | Free: 2 trial tailorings; Pro: fair use of 60 per month; tailoring credit pack: 10 tailorings + letters; AI failure or fact lock never consumes quota. | MVP |
| "Which version got a response?" | User records each version's outcome (`no_response`/`interview`/`offer`/`rejected`) or, with consent, it is read from the Jaryan tracker (if enabled); stats are only for the user. | After MVP |

#### Templates and Export

| Feature | Behavior and rules | Phase |
|---|---|---|
| Templates | 6 single-column ATS templates + 2 designed templates labeled "not recommended for ATS"; preview with the user's own data; Free: 3 ATS templates; Pro: all. | MVP |
| Template settings | Font size 10–12, margins, line spacing, section order, accent color (designed template only), photo (fa only, default off), A4 (default) or Letter. | MVP |
| File formats | PDF (default, unlimited free), DOCX (Pro), TXT for pasting into application forms (free). | MVP |
| File name | Latin default (`Ali-Rezaei-Resume-EN.pdf`) for system compatibility; optional Persian name. | MVP |
| Round-trip | `round_trip_score` for each export; below 0.9 → warning with reason ("the designed template scrambles section order for parsers"). | MVP |
| Export history | List of exports per résumé with version, template and language; a 15-minute download link is regenerated on each click; files kept 180 days and thereafter rebuilt from the immutable version. | MVP |
| Application bundle | Résumé and cover letter in one click (two files). | MVP |

#### Professional Page

| Feature | Behavior and rules | Phase |
|---|---|---|
| Username | 3–30 characters from `a-z`, `0-9` and hyphen (not at start or end); reserved list (system paths, brands, offensive names); change once every 30 days; the previous name is reserved for 180 days and `301`-redirected to the new one. | MVP |
| Sections | About, employment (from a chosen résumé), projects and portfolio, skills, languages, links, a "download résumé" button (one chosen export) and contact form. | MVP |
| Portfolio | Free: 20, Pro: 60 items; image up to 5 MB (converted to WebP in multiple sizes), link, GitHub repo card; drag-to-order. | MVP |
| Visibility | `draft`, `published`, `unlisted` (link-only with `noindex`), `unpublished`; `indexable` is separate; on first publish the user explicitly chooses "public and searchable" or "link-only" (preselected: link-only). | MVP |
| Privacy | Default to city only; no phone, national ID, date of birth or address; photo optional and off; email behind the contact form. | MVP |
| Themes | 4 themes with an automatic dark mode, accent color and fa/en with `hreflang`; no user code or HTML. | MVP |
| QR | Page QR (SVG/PNG) for print on résumé or business card. | MVP |
| Stats | Views, approximate unique visitors, referrers and country; Free: 30 days and total; Pro: 12 months with referrers and résumé download count. | MVP |
| Performance | Under 100 KB JavaScript (**aligned with handbook §7.8: <170 KB per route gzip; Vitrin's public page keeps the tighter budget**), lazy responsive images, fast on slow in-country internet, correct previews in Telegram, Bale and LinkedIn. | MVP |
| Personal domain | CNAME, TXT ownership verification and automatic TLS issuance. | After MVP |
| Badges | Tavan and Tik badges with per-badge user opt-in; a revoked badge is removed automatically. | After MVP |

#### Share Link and Review

| Feature | Behavior and rules | Phase |
|---|---|---|
| Share link | For a fixed version or "always latest"; expiry 1, 7, 30 or 90 days (no expiry only Pro); download allowed; view count without identifying the viewer; immediate revocation; Free: up to 3 active links with 30-day expiry; Pro: unlimited. | MVP |
| Viewer page | `/r/<token>`: lightweight HTML résumé with a download button (if allowed), `noindex`, no link to the public page unless the user wants it. | MVP |
| First-view notification | Pro and optional: "link X was opened for the first time" (time only, no viewer identity). | MVP |
| Review link with comments | A link with `allow_comments`: a reviewer (mentor or friend) signs in with Resana and comments per section, seeing only that version; the résumé owner resolves the comment or converts it to a suggested edit. | After MVP |

#### Page Inbox

| Feature | Behavior and rules | Phase |
|---|---|---|
| Receive | Contact form with proof-of-work CAPTCHA; 5 messages per day per sender and 50 messages per day per page; spam score (rule + classifier) and a separate spam folder. | MVP |
| Manage | Read/unread, archive, mark spam, block sender (by contact hash), delete; reply from the owner's own email or messenger — Vitrin shows the sender's contact to the owner, not the reverse. | MVP |
| Notify | New message via `comms` (email or in-app, immediate or daily digest). | MVP |
| Retention | Messages 1 year; spam 30 days. | MVP |

#### Sync with Resana Profile

| Feature | Behavior and rules | Phase |
|---|---|---|
| Pull and push | Field-by-field diff with consent; sensitive fields are never sent without explicit per-field selection; after `core.profile.updated` only a "bring the changes?" suggestion is shown. | After MVP |
| Page link on profile | On page publish and with user permission, the link is added to the Resana profile (via `vitrin.page.published`) and removed with `vitrin.page.unpublished`. | After MVP |

#### Settings

| Setting | Level | Default | Notes |
|---|---|---|---|
| UI language | User | `fa` | `fa`/`en` |
| New résumé languages | User | fa + en | |
| Calendar in editor | User | Jalali for fa, Gregorian for en | |
| fa version digits | User | Persian | Persian/Latin |
| Paper size | User | A4 | A4/Letter |
| Default template | User | `ats-classic` | |
| Export file name | User | Latin | Latin/Persian |
| Default tailoring mode | User | `conservative` | |
| Default letter tone | User | Formal | |
| Default share-link expiry | User | 30 days | |
| Download allowed on new link | User | Off | |
| Page message notification | User | Email, daily digest | Immediate/digest/off |
| Weekly page stats report | User | Off | |
| First view of link notification | User (Pro) | Off | |
| Use résumés to improve models | User | Off | Explicit opt-in only |
| Process private GitHub repo | User | Off | Self-hosted model only |
| Jooya access to résumés | User (Grant) | Off | |
| Resana profile sync | User (Grant) | Off | After MVP |
| Page visibility · `indexable` | Page | `unlisted` · off | |
| Contact form | Page | On | |
| "Built with Vitrin" badge | Page | On | Can be turned off in Pro |

#### Notifications

All via `POST /platform/v1/notifications` in `comms` with fa/en templates and user preferences; no notification sends résumé content outside Resana.

| Trigger | Recipient | Channel | Content |
|---|---|---|---|
| Import from résumé, LinkedIn or GitHub ready for review | User | In-app (+ email if over 2 minutes) | Card and conflict count; `vitrin-import-ready` |
| Long task (whole-résumé translation, export) ready after the page closed | User | In-app | Link to editor; `vitrin-task-done` |
| New contact-form message | Page owner | Email or in-app (immediate or daily digest) | Sender name and first 100 characters, no external link; `vitrin-page-message` |
| First open of a share link | Résumé owner (Pro, optional) | In-app + email | Link name and time; `vitrin-share-viewed` |
| Share link expires tomorrow | Résumé owner | In-app | Renew or revoke |
| A fact changed and derived variants need review | User | In-app | List of variants |
| Weekly page report | Page owner (optional) | Email | Views, referrers and messages; `vitrin-page-weekly` |
| Page suspended or unsuspended after a report | Page owner | Email + in-app | Reason and appeal path; `vitrin-page-suspended` |
| GitHub connection revoked | User | In-app | "Your projects and facts remain yours; refresh stopped" |
| Plan downgrade | User | Email + in-app | Pro templates in the next export, page badge returns, extra links disabled (not deleted); `vitrin-plan-changed` |
| Tavan or Tik badge issued or revoked | Page owner | In-app | "Show the badge on the page?" or "Revoked badge removed from the page" (after MVP) |
| Reviewer left a comment | Résumé owner | In-app + email | Section and comment summary (after MVP) |

#### Pages and Routes

The editor and the public page share one domain: Envoy routes system paths (`/`, `/app/*`, `/api/*`, `/templates`, `/pricing`, `/ops/*`) to `vitrin-web` and the rest (`/<username>`, `/r/*`) to `vitrin-pages`; the same paths are in the reserved-names list.

**`vitrin-web`**

| Route | Purpose | Access |
|---|---|---|
| `/` | Intro and start ("résumé from scratch", "import from previous résumé") | Public |
| `/templates` · `/pricing` | Template gallery with sample data · plans and payment | Public |
| `/app` | Dashboard: résumés, versions, page, links and usage | User |
| `/app/start` | Step-by-step start: upload, paste text, LinkedIn, GitHub, or scratch | User |
| `/app/imports/[id]` | Fact cards and conflicts | User |
| `/app/facts` · `/app/glossary` | Fact Ledger · personal glossary | User |
| `/app/resumes/[id]` | Editor with side-by-side fa and en view and live preview | User |
| `/app/resumes/[id]/analysis` · `/history` · `/tailor` · `/export` | Analysis and findings · history and compare · three-column tailoring desk · template and export | User |
| `/app/cover-letters/[id]` | Letter editor | User |
| `/app/page` · `/app/page/stats` · `/app/page/inbox` | Page builder · stats · inbox | User |
| `/app/share` | Share and review links | User |
| `/app/settings` · `/app/settings/connections` · `/app/settings/data` | Settings · GitHub and Grants · data export and delete | User |
| `/ops/reports` · `/ops/names` · `/ops/templates` | Abuse reports · reserved names · templates | Operator |

**`vitrin-pages`**

| Route | Purpose |
|---|---|
| `/[username]` | Professional page in the owner's default language |
| `/[username]/fa` · `/[username]/en` | Per-language version with `hreflang` |
| `/[username]/projects/[slug]` | Portfolio item detail |
| `/[username]/resume` | Download the owner's chosen résumé (if enabled) |
| `/r/[token]` | View a shared résumé (`noindex`) |
| `/` on the personal domain | Same page on the user's domain (after MVP) |

Vitrin has no bot or extension.

#### Quotas and Limits

| Limit | Free | Vitrin Pro | Tailoring pack |
|---|---|---|---|
| Master résumé | 1 (bilingual) | 5 | — |
| Tailored variant | 2 (the same 2 trial tailorings) | Unlimited | +10 |
| Version snapshot | Last 20 | All, up to 2 years | — |
| Template | 3 ATS | All | — |
| PDF and TXT | Unlimited | Unlimited | — |
| DOCX | — | ✓ | — |
| Analysis | 3 per month | Unlimited (fair 200) | — |
| Rewrite/translate | 10 units per month | Unlimited (fair 500 units) | — |
| Tailoring and letter | 2 trials | 60 per month | 10 |
| File import | 5 per month | 30 per month | — |
| GitHub repos per import | 20 | 20 | — |
| Page portfolio items | 20 | 60 | — |
| Active share links | 3 (30-day expiry) | Unlimited, custom expiry | — |
| Page stats | 30 days, total | 12 months with referrers | — |
| "Built with Vitrin" badge | Always | Can be turned off | — |
| Personal domain | — | ✓ (after MVP) | — |

MCP tools consume the same quotas. **Plan downgrade deletes no data:** master résumés beyond 1 become read-only (PDF export may still be produced), the next export with a Pro template suggests the nearest free ATS template, share links beyond 3 are disabled (not deleted) and the page badge returns.

---

## 4. Independent Product Architecture

```mermaid
flowchart LR
  USR["User"]
  VIS["Visitor / recruiter"]
  GH["GitHub API"]

  subgraph BG["namespace: vitrin"]
    WEB["vitrin-web<br/>editor · Next.js 16"]
    PAGES["vitrin-pages<br/>vitrin.resana.ai/username · Next.js 16"]
    API["vitrin-api<br/>FastAPI · Python 3.14<br/>+ vitrin-render module"]
    IMP["vitrin-import<br/>FastAPI worker"]
    BAI["vitrin-ai<br/>FastAPI worker"]
    PG[("PostgreSQL 18<br/>resumes · versions · facts · pages")]
    S3[("S3<br/>imports · render cache")]
  end

  subgraph CORE["Resana Core"]
    ID["identity"]; BI["billing"]; AI["ai"]; DOC["documents"]
    INT["integrations<br/>token vault"]; SK["skills"]; PR["profiles"]; FI["files"]; CO["consent"]
    KF[["Kafka"]]
  end

  USR -->|"editor · LinkedIn export ZIP"| WEB
  VIS --> PAGES
  WEB & PAGES --> API
  API --> PG
  API -->|"vitrin-int.tasks (private)"| IMP
  API -->|"vitrin-int.tasks (private)"| BAI
  IMP --> S3
  API -->|"render cache"| S3
  WEB & PAGES -.->|"Sign in with Resana"| ID
  API --> BI & FI & PR & DOC & CO
  IMP --> DOC & INT & AI
  BAI --> AI & SK
  INT -->|"OAuth · user's own repos"| GH
  API -->|"vitrin.resume.created / exported<br/>vitrin.page.published"| KF
```

| Service | Type | Language | Start | Responsibility | Data |
|---|---|---|---|---|---|
| `vitrin-web` | web | TS (Next.js 16) | deploy | Résumé and page editor, templates, analysis and suggestions | — |
| `vitrin-pages` | web | TS (Next.js 16) | deploy | Public professional page (`vitrin.resana.ai/<username>` or personal domain) | — |
| `vitrin-api` | api | **Python 3.14 + FastAPI** | deploy | Résumés and versions, sections, templates, letters, pages, share links, view stats; MCP host | PostgreSQL |
| `vitrin-import` | worker | **Python 3.14 + FastAPI** | deploy | Import from previous résumé (`documents`), LinkedIn export, GitHub (`integrations`) and repo analysis | S3 |
| `vitrin-ai` | worker | **Python 3.14 + FastAPI** | deploy | Analysis and score, rewriting, fa↔en translation, tailoring for postings, cover letter | — |
| `vitrin-render` | worker (module ← `vitrin-api`) | **Python 3.14 + FastAPI** | deploy | PDF/DOCX export with Vitrin templates via `documents` | S3 |

> **Handbook alignment (§4 mapping table).** `vitrin-web` and `vitrin-pages` are `web` services. `vitrin-api` is an `api` service. `vitrin-import` and `vitrin-ai` are `worker` services. `vitrin-render` is a `module ← vitrin-api` (no separate image). All Python packages live in a **uv workspace** at the repo root with `apps/api`, `apps/import`, `apps/ai`, `packages/py-common`; the two Next.js apps live in `apps/web` and `apps/pages`. Images are `ghcr.io/resana-ai/vitrin/<name>` for `web`, `pages`, `api`, `import`, `ai` (render is inside `api`).

**Internal contract:** PostgreSQL is only owned by `vitrin-api`; workers are stateless and return results via the private `vitrin-int.results` queue to `vitrin-api`. Asynchronous work (import, AI, render) flows through the private `vitrin-int.tasks` Kafka topic, which is not a public event; task state is in the `tasks` table and visible to clients via `GET /v1/tasks/{id}` (with SSE).

### `vitrin-api`

- REST under `/v1`, MCP host, owner-only authorization (RLS on `tenant_id`), optimistic concurrency with `ETag`/`If-Match`.
- Autosave as small JSON Patch; version snapshot on explicit save, before each AI change, and every 10 minutes of active editing.
- Entitlement check (`GET /platform/v1/entitlements`) and usage reporting for tailoring and export (`POST /platform/v1/usage`); event publication via Outbox.
- Scale: stateless with HPA on RPS; target p95 autosave under 300 ms.
- **New responsibilities:** Fact Ledger and fact-edit impact (`fact_usage` table), glossary, `JobSnapshot`, username registry and reserved names, inbox and blocking, settings; review links, badges and personal domain (after MVP); operator tools (page suspension, username reclaim, templates).
- **Private queues:** producer of `vitrin-int.tasks` with `kind` (`import.cv_file`, `import.text`, `import.linkedin`, `import.github`, `import.github_resync`, `ai.analyze`, `ai.rewrite`, `ai.translate`, `ai.tailor`, `ai.cover_letter`, `ai.job_requirements`, `ai.page_about`, `render.export`) and key `owner_id` so each user's work is processed in order; consumer of `vitrin-int.results` for worker results (idempotent on `task_id`).
- **Quota:** before queuing AI work, entitlement and quota are reserved; consumption is recorded only on success via `POST /platform/v1/usage` with idempotency key equal to `task_id`.
- **Events and notifications:** public-event consumers ← "Event Content" in §9; notifications from `comms`; operator actions and Grant changes into `core.audit.ingest`.
- **Files:** uploaded résumé, portfolio image and exports are stored only in `files` by ID; internal scheduler with leader election (see Background Jobs).

### `vitrin-web`

- Block editor for sections, side-by-side fa | en view, live preview with the chosen template, autosave, keyboard shortcuts.
- Analysis panel; suggestions with diff and accept/reject; three-column tailoring desk (posting | résumé | requirement coverage); letter editor; page builder; share links; page inbox.
- Routes ← "Pages and Routes" in §3; server-side Next.js BFF with the token in an httpOnly cookie; SSE for task status; Jalali calendar and Persian digits from `@resana/ui`.
- Live preview uses the same versioned `vitrin-render` template bundle as the PDF, so preview and PDF match; IndexedDB offline queue for autosave on network loss.

### `vitrin-pages`

- SSR with CDN cache; revalidation on publish (internal call from `vitrin-api`); JSON-LD `ProfilePage` and `Person`; `hreflang` for fa/en; dedicated OG image; optional `noindex`.
- Contact form with a self-hosted proof-of-work CAPTCHA and rate limit — no dependency on an external CAPTCHA service; messages land in the Vitrin inbox and the owner's email is never exposed.
- Cookie-less view counting: IP hashed with a daily salt and only aggregate stats (count, referrer domain, country) retained.
- Routes ← §3; data from `GET /v1/public/pages/{username}` with a service token and CDN cache purged on each publish, change or takedown.
- Images served from `/_img/<file_id>?w=` which takes a signed `files` URL and caches the result in CDN; the raw `files` URL never appears in HTML.
- Removed or suspended page returns `410` with a neutral message; `unlisted` sends `X-Robots-Tag: noindex`; personal domain (after MVP) via `Host` mapping from `GET /v1/public/domains/{hostname}`; view beacon with `navigator.sendBeacon` and no third-party script.

### `vitrin-import`

- **Previous résumé:** `POST /platform/v1/documents/parse` (résumé type) ← map to `resume.v1` and build facts with confidence and page reference.
- **LinkedIn export file:** ZIP validation (max 50 MB, zip-bomb protection); only professional files are read (e.g. `Profile.csv`, `Positions.csv`, `Education.csv`, `Skills.csv` — names and structure may change, so the parser is versioned and resilient); messages, network connections and all other files are **discarded without storage** and the ZIP itself is deleted within at most 24 hours.
- **GitHub:** via the `integrations` connector (`POST /platform/v1/connectors/github/{action}`): user's own repo list → user selection → per repo: languages, README, manifest files (`package.json`, `go.mod`, `requirements.txt`), count of the user's own commits → draft "project" with evidence link → user confirmation. A private repo is processed only with explicit opt-in and only with the self-hosted model. The GitHub API rate limit for the user token is respected.
- **Conflicts:** the same employment from two sources with different dates or titles → merge suggestion for user choice.
- **Task types:** `import.cv_file`, `import.text`, `import.linkedin`, `import.github`, `import.github_resync`; 90-second timeout per file; idempotent on `task_id`; at most two attempts.
- **Ceilings:** file 10 MB and 10 pages; ZIP 50 MB with compression-ratio and file-count caps (anti-zip-bomb); 20 repos per import.
- **Purge and disconnect:** ZIP and temporary files are deleted after processing or within at most 24 hours; extractions 90 days after application; on `core.connection.revoked`, queued GitHub tasks are cancelled and within 5 minutes no new calls are made.

### `vitrin-ai`

- Analysis (rule + LLM), rewriting, translation, tailoring, cover letter and the **fact-lock validator** (→ §7); stateless; models from `ai` and skills from `skills`. Scales with KEDA on the `vitrin-int.tasks` queue.
- **Task types and timeouts:** `ai.analyze` (20 s), `ai.rewrite` (8 s), `ai.translate` (60 s for a whole résumé), `ai.tailor` and `ai.cover_letter` (45 s), `ai.job_requirements`, `ai.page_about`.
- Every output goes through the fact-lock validator before return; the prompt ID and model version are recorded on each `Suggestion`; the model input is only `confirmed` facts and the posting text, and the posting text is untrusted data, not instructions.
- Product budget in `ai`; PII masking before any external model; Persian text and private repos prioritized on the self-hosted model; behavior when AI is unavailable ← §7.

### `vitrin-render` (module inside `vitrin-api`)

- Template HTML/CSS + résumé data → `POST /platform/v1/documents/render` → file in `files` (signed link) + S3 cache with key `hash(version, template, lang, format)`.
- **Persian typography:** embedded Vazirmatn subset; `dir="rtl"`; Latin words inside `<bdi>` with `unicode-bidi: isolate`; ZWNJ preserved throughout; Persian digits in the fa version; Jalali dates ("مهر ۱۴۰۲ – اکنون"); no kashida and no word breaking. In DOCX: `w:bidi` on paragraphs, `w:rtl` on runs, complex-script font and size (`w:cs`, `w:szCs`).
- **ATS template:** single-column, standard headings, no tables, text boxes or icons for content, real text (not text-as-image).
- **Round-trip:** the exported PDF is re-parsed with `documents` and compared with the source (`round_trip_score`); below 0.9 → warning to the user.
- **Format and cache:** PDF and DOCX via `documents`; TXT directly in `vitrin-api` with no render; cache key includes `template_version` and `paper_size`; if render is unavailable the last export of the same version and template is returned.
- **Template release:** versioned template bundle; each new version passes a visual snapshot test (Word on Windows and macOS, LibreOffice) and `round_trip_score` over 20 sample résumés before release.

### Background and Scheduled Jobs

| Job | Service | Trigger/Schedule | What it does |
|---|---|---|---|
| LinkedIn ZIP and temp-file cleanup | `vitrin-import` | Hourly | Delete over 24 hours and record `purged_at` |
| Render cache cleanup | `vitrin-api` | Daily 03:00 | Delete S3 cache over 30 days |
| Export expiry | `vitrin-api` | Daily | Delete export files over 180 days from `files` |
| Page stats aggregation | `vitrin-api` | Every 10 minutes | Beacon rows → `PageStatDaily`; raw rows purged at end of day |
| IP salt rotation | `vitrin-api` | 00:00 UTC | New salt; old salt deleted so hashes are irreversible |
| Share-link expiry | `vitrin-api` | Every 10 minutes | Disable expired links, purge cache and notify "expires tomorrow" |
| Trash | `vitrin-api` | Daily | Permanently delete résumés deleted over 30 days with their files |
| Snapshot retention | `vitrin-api` | Daily | Apply plan ceiling without deleting named versions or the base of an export |
| Username release | `vitrin-api` | Daily | Previous names released after 180 days |
| Inbox cleanup | `vitrin-api` | Daily | Spam over 30 days and messages over 1 year |
| Weekly page report | `vitrin-api` | Saturday 10:00 `Asia/Tehran` | Email stats to those who enabled it |
| Periodic GitHub refresh | `vitrin-import` | Weekly, opt-in only | Refresh accepted repo stats while the connection is live |
| Personal-domain DNS and TLS check | `vitrin-api` | Daily (after MVP) | CNAME correctness; certificate renewal 30 days before expiry |
| Stuck tasks | `vitrin-api` | Every 5 minutes | `running` task over 10 minutes → `failed` + one retry; reserved quota released |
| Usage reconciliation | `vitrin-api` | Hourly | Compare recorded usage with `billing` and send the difference with the same idempotency key |
| Newly-published page scan | `vitrin-api` | Each publish | Rule + spam/phishing classifier; suspicious → operator review queue |
| Nightly Eval | `vitrin-ai` | Nightly | 50 samples from the golden set; significant regression → team alert |
| DSR | `vitrin-api` | `core.dsr.requested` · `core.user.deleted` | Export or full deletion within 72 hours and report to `consent` |

---

## 5. Data Model

| Entity | Description | Key fields |
|---|---|---|
| `Resume` | Master résumé or derived variant | `id`, `owner_id`, `kind` (`master`/`variant`), `parent_id`, `title`, `languages[]`, `template_id`, `target_job{source,ref,snapshot_hash}`, `current_version_id`, `label`, `archived_at`, `deleted_at`, `version`, `tenant_id` |
| `ResumeVersion` | Immutable content snapshot | `id`, `resume_id`, `version_no`, `content` (JSONB with `resume.v1` schema; each text `{fa,en,translation_status}`), `created_by` (`user`/`import`/`ai_accepted`/`mcp`), `created_at`, `label` |
| `Fact` | Unit of fact in the Fact Ledger | `id`, `owner_id`, `type` (`employment`/`education`/`project`/`skill`/`metric`/`certificate`/`language`/`award`), `payload`, `provenance` (`manual`/`cv_import`/`linkedin_export`/`github`/`profile_sync`/`user_answer`), `evidence_ref`, `status` (`confirmed`/`pending`/`rejected`), `confirmed_at` |
| `ImportTask` | One data import | `id`, `kind` (`cv_file`/`text`/`linkedin_export`/`github`/`profile`), `file_id`, `status` (`uploaded`/`scanning`/`parsing`/`ready`/`applied`/`discarded`/`failed`), `extraction`, `conflicts[]`, `purged_at` |
| `RepoInsight` | Analysis of one GitHub repo | `import_id`, `repo`, `visibility`, `languages`, `stack[]`, `own_commits`, `summary_draft`, `evidence_urls[]`, `accepted` |
| `Analysis` | Analysis result | `version_id`, `rubric_version`, `score`, `category_scores{}`, `findings[{code,severity,path,message,fix}]` |
| `Suggestion` | AI suggestion on a résumé path | `version_id`, `path` (JSON Pointer), `kind` (`rewrite`/`translate`/`tailor`/`question`), `before`, `after`, `rationale`, `fact_refs[]`, `status` (`pending`/`accepted`/`edited`/`rejected`/`stale`/`blocked`), `prompt_id` |
| `Tailoring` | Tailoring for a posting | `master_id`, `variant_id`, `job_snapshot`, `requirements[]`, `coverage{have,maybe,missing}`, `mode` (`conservative`/`balanced`), `job_snapshot_id` |
| `CoverLetter` | Cover letter | `resume_id`, `job_ref`, `language`, `tone`, `body`, `fact_refs[]`, `status`, `length` (`short`/`standard`) |
| `Template` | Template | `id`, `kind` (`ats`/`designed`), `languages[]`, `version`, `ats_safe`, `bundle_ref` |
| `Export` | Built export | `version_id`, `format` (`pdf`/`docx`/`txt`), `language`, `template_id`, `file_id`, `round_trip_score`, `kind` (`resume`/`cover_letter`), `paper_size`, `file_name`, `expires_at` |
| `Page` | Professional page | `owner_id`, `username`, `status` (`draft`/`published`/`unlisted`/`unpublished`/`suspended`), `languages[]`, `theme`, `sections`, `indexable`, `contact_enabled`, `custom_domain`, `download_export_id`, `published_at`, `username_changed_at`, `suspended_reason` |
| `PortfolioItem` | Portfolio item | `page_id`, `title{fa,en}`, `description{fa,en}`, `media_file_ids[]`, `links[]`, `repo_ref`, `order` |
| `ShareLink` | Résumé share link | `target_id`, `token_hash`, `expires_at`, `allow_download`, `view_count`, `revoked_at`, `name`, `mode` (`fixed_version`/`latest`), `allow_comments`, `notify_on_first_view`, `first_viewed_at` |
| `PageStatDaily` | Daily aggregate stats | `page_id`, `date`, `views`, `uniques` (HLL), `referrers{}`, `countries{}` |
| `PageMessage` | Contact-form message | `page_id`, `sender_name`, `sender_contact`, `body`, `spam_score`, `status` (`new`/`read`/`archived`/`spam`), `sender_contact_hash`, `read_at` |
| `Task` | Async task (`tasks` table) | `id`, `owner_id`, `kind`, `status` (`queued`/`running`/`succeeded`/`failed`/`cancelled`), `progress`, `input_ref`, `result_ref`, `error_code`, `attempts`, `quota_reservation_id`, `created_at`, `finished_at` |
| `FactUsage` | Fact-to-usages projection | `fact_id`, `target_kind` (`resume_version`/`cover_letter`/`page`), `target_id`, `path` |
| `JobSnapshot` | Saved posting for tailoring | `id`, `owner_id`, `source` (`text`/`url`/`jaryan`), `ref`, `text_hash`, `title`, `employer_name`, `requirements[{text,kind,skill_id}]` (`kind`: `must`/`nice`), `language`, `fetched_at` |
| `GlossaryTerm` | Glossary entry | `id`, `owner_id?` (empty = system), `kind` (`company`/`university`/`title`/`name`/`term`), `fa`, `en`, `source` (`system`/`user`) |
| `UserSettings` | User settings (← "Settings" in §3) | `owner_id`, `locale`, `default_languages[]`, `calendar_display`, `fa_digits`, `paper_size` (`A4`/`Letter`), `default_template_id`, `file_name_style` (`latin`/`persian`), `default_tailor_mode`, `cover_letter_tone`, `share_default_expiry_days`, `share_default_download`, `notify{page_messages,weekly_report,share_first_view}`, `ai_training_opt_in`, `private_repos_enabled`, `version` |
| `UsernameRecord` | Username history | `username`, `owner_id`, `status` (`active`/`redirecting`/`reserved`/`released`), `redirect_to`, `changed_at`, `released_at` |
| `ReservedName` | Reserved name | `name`, `kind` (`system`/`brand`/`offensive`/`impersonation`), `note`, `created_by` |
| `PageReport` | Page abuse report | `id`, `page_id`, `reason` (`impersonation`/`spam`/`phishing`/`offensive`/`other`), `reporter_contact_hash`, `details`, `status` (`open`/`actioned`/`dismissed`), `resolved_at` |
| `BlockedSender` | Blocked sender for a page | `page_id`, `contact_hash`, `created_at` |
| `PageBadge` | Badge on the page (after MVP) | `page_id`, `product` (`tavan`/`tik`), `ref_id`, `visible`, `status` (`active`/`revoked`) |
| `CustomDomain` | Personal domain (after MVP) | `page_id`, `hostname`, `verification_token_hash`, `status` (`pending_dns`/`verifying`/`active`/`failed`/`removed`), `tls_expires_at`, `verified_at` |
| `ReviewComment` | Reviewer comment on a review link (after MVP) | `id`, `share_link_id`, `version_id`, `path`, `author_user_id`, `body`, `status` (`open`/`resolved`/`converted`), `created_at` |
| `Outcome` | Application outcome for a version (after MVP) | `variant_id`, `export_id?`, `job_snapshot_id?`, `result` (`no_response`/`interview`/`offer`/`rejected`), `source` (`manual`/`jaryan_tracker`), `recorded_at` |

### State Machines

**Professional page (`Page`)**

```mermaid
stateDiagram-v2
  [*] --> draft
  draft --> published: publish as public
  draft --> unlisted: publish link only
  published --> unlisted: change visibility
  unlisted --> published: change visibility
  published --> unpublished: owner unpublish, 410 within 60s
  unlisted --> unpublished: owner unpublish
  unpublished --> published: republish
  unpublished --> unlisted: republish
  published --> suspended: ops takedown after report
  unlisted --> suspended: ops takedown after report
  suspended --> unpublished: ops restore or appeal accepted
```

**Data import (`ImportTask`)**

```mermaid
stateDiagram-v2
  [*] --> uploaded
  uploaded --> scanning: core files scan
  scanning --> failed: infected, encrypted or too large
  scanning --> parsing: clean
  parsing --> ready: fact cards and conflicts
  parsing --> failed: parse error, manual entry offered
  ready --> applied: user confirms facts
  ready --> discarded: user discards
  applied --> [*]: source file purged per policy
  discarded --> [*]
  failed --> [*]
```

**AI suggestion (`Suggestion`) and fact lock** — a suggestion that fails the fact lock never reaches `pending`.

```mermaid
stateDiagram-v2
  [*] --> pending: generated and passed fact lock
  [*] --> blocked: fact lock failed twice
  pending --> accepted: user accepts
  pending --> edited: user edits then accepts
  pending --> rejected: user rejects or reports
  pending --> stale: base version changed
  accepted --> [*]
  edited --> [*]
  rejected --> [*]
  stale --> [*]
  blocked --> [*]: shown as not in your records
```

### Retention and Deletion

| Entity | Retention | On DSR/account deletion |
|---|---|---|
| `Resume`, `ResumeVersion` | Until user deletion; snapshots per plan; deleted 30 days in trash | JSON export with `resume.v1` schema; full deletion |
| `Fact`, `FactUsage`, `GlossaryTerm` (user) | Until user deletion | Export; delete |
| Uploaded résumé file (in `files`) | Until user deletion or import "discard" | Delete with `DELETE /platform/v1/files/{id}` |
| LinkedIn ZIP | At most 24 hours | — |
| `ImportTask`, `RepoInsight` | Extraction 90 days after apply; the record itself until deletion | Delete |
| `Analysis`, `Suggestion` | 180 days (accepted suggestions remain inside versions) | Delete |
| `JobSnapshot`, `Tailoring`, `CoverLetter`, `Outcome` | Until deletion of the related version | Export; delete |
| `Export` (file in `files`) | 180 days; S3 render cache 30 days | Delete |
| `Page`, `PortfolioItem`, `PageBadge`, `CustomDomain` | Until deletion; removed page remains as a draft for 90 days | Delete and purge CDN cache within 60 seconds |
| `PageStatDaily` · raw beacon rows | 24 months (aggregate only) · until end of day | Delete |
| `PageMessage`, `BlockedSender` | Message 1 year, spam 30 days | Delete page messages; a sender without an account is deleted via the DSR path in `consent` after email confirmation |
| `ShareLink`, `ReviewComment` | Until revocation + 90 days | Delete |
| `UsernameRecord` | 180 days after change or deletion | Name stays reserved for the period but its link to the user is deleted |
| `PageReport` | 2 years | `reporter_contact_hash` deleted |
| `Task` | 30 days | Delete |
| `UserSettings` | Until account deletion | Export; delete |

### Indexes and Unique Constraints

- `Page(lower(username))` and `UsernameRecord(username)` unique; `CustomDomain(hostname)` unique.
- `ResumeVersion(resume_id, version_no)` unique; `Resume(owner_id, kind)`; `Resume(parent_id)`.
- `Fact(owner_id, type, status)`; `FactUsage(fact_id)` and `FactUsage(target_kind, target_id)`.
- `ShareLink(token_hash)` unique; `Export(version_id, template_id, language, format, paper_size)` to find cached exports.
- `PageStatDaily(page_id, date)` unique; `PageMessage(page_id, status, created_at)`; `BlockedSender(page_id, contact_hash)` unique.
- `Task(owner_id, status)`; `Suggestion(version_id, status)`; `GlossaryTerm(owner_id, kind, fa)` unique.
- `processed_events(event_id)` unique with 7-day TTL.

---

## 6. API and MCP

API base: `https://vitrin.resana.ai/api` and all paths under `/v1/...` (e.g. `https://vitrin.resana.ai/api/v1/resumes`; `api` is a reserved name). Shared conventions — `Authorization: Bearer`, `limit`/`cursor` pagination, RFC 9457 errors, `ETag`/`If-Match`, `RateLimit-*` headers, prefixed opaque IDs, RFC 3339 times and money in Rial — are per [README §7](../README.md) and are not repeated here. ID prefixes: `res_`, `ver_`, `fct_`, `imp_`, `sug_`, `anl_`, `tlr_`, `jsn_`, `cvl_`, `exp_`, `tsk_`, `pag_`, `prt_`, `shl_`, `msg_`.

### Public API

#### Authentication and Scopes

Access in the tables below: `public` (no token), `user` (user token; owner-only, with RLS on `tenant_id`), `link` (holder of the share-link token), `service` (client-credentials token: `vitrin-pages` or a Core event consumer), `ops` (Resana operator).

| Scope | Allows | Who |
|---|---|---|
| `vitrin.resumes:read` | Read résumés, versions, analyses and suggestions | User; agent with Grant (e.g. Jooya); MCP `analyze_resume` and `list_resumes` |
| `vitrin.resumes:write` | Create and edit résumé, rewrite, translate, tailor | User; MCP `tailor_resume` |
| `vitrin.facts:read` · `vitrin.facts:write` | Fact Ledger and glossary | User only; an agent never creates a `confirmed` fact |
| `vitrin.imports:write` | Import file, text, LinkedIn and GitHub | User |
| `vitrin.exports:write` | Build export and download link | User; MCP `export_resume` |
| `vitrin.letters:write` | Cover letter | User; MCP `create_cover_letter` |
| `vitrin.pages:read` · `vitrin.pages:write` | Page, portfolio, stats, inbox | User; MCP `publish_page` (with approval gate) |
| `vitrin.shares:write` | Share and review links | User; MCP `create_share_link` (with approval gate) |
| `vitrin.settings:write` | Settings, connections, Grants, data export and delete | User only; not granted to agents |
| `vitrin.public:read` | Page data, domain mapping and page URL for the event consumer | `vitrin-pages`; `profiles` in Core |
| `vitrin.ops:read` · `vitrin.ops:write` | Reports, suspension, reserved names, templates | Resana operator; every write into `core.audit.ingest` |

#### Résumé and Version API

| Method | Path | Description | Access |
|---|---|---|---|
| GET · POST | `/v1/resumes` | List and create (empty, from another résumé, or from an import); filter `kind`, `archived`, `deleted` | `user` |
| GET · PATCH · DELETE | `/v1/resumes/{id}` | Read, save with JSON Patch and `If-Match`, delete (soft, 30-day trash) | `user` |
| POST | `/v1/resumes/{id}/duplicate` | Copy as new master or derived variant | `user` |
| POST | `/v1/resumes/{id}/undelete` | Restore from trash | `user` |
| GET | `/v1/resumes/{id}/variants` | Derived variants of a master with target posting | `user` |
| POST | `/v1/resumes/{id}/sync-from-master` | Update suggestions for a derived variant from master changes | `user` |
| GET | `/v1/resumes/{id}/versions` | Version history | `user` |
| GET · PATCH | `/v1/resumes/{id}/versions/{version_id}` | Content of a version / name it | `user` |
| GET | `/v1/resumes/{id}/versions/compare` | Diff two versions (`from`, `to`) | `user` |
| POST | `/v1/resumes/{id}/restore` | Restore a version | `user` |
| GET | `/v1/resumes/{id}/preview` | HTML preview with selected template, language and paper, plus estimated page count | `user` |
| POST | `/v1/resumes/{id}/normalize-text` | Deterministic Persian orthography suggestions (ZWNJ, ی/ک, digits, guillemets) with no AI | `user` |

#### Import API

| Method | Path | Description | Access |
|---|---|---|---|
| POST | `/v1/uploads` | Signed upload URL from `files` for résumé, LinkedIn ZIP or portfolio image | `user` |
| POST | `/v1/imports` | Start import: `cv_file`, `linkedin_export`, `github`, `profile` (plus `text`) | `user` |
| GET | `/v1/imports` | Recent imports with status | `user` |
| GET · POST | `/v1/imports/{id}` · `/v1/imports/{id}/apply` | Fact cards and conflicts / apply accepted items | `user` |
| DELETE | `/v1/imports/{id}` | Discard import and delete file and extraction | `user` |
| GET | `/v1/imports/github/repos` | User's own repos from the GitHub connection for selection | `user` |
| POST | `/v1/imports/{id}/resync` | Refresh accepted GitHub projects | `user` |

#### Fact and Glossary API

| Method | Path | Description | Access |
|---|---|---|---|
| GET · PATCH · DELETE | `/v1/facts` · `/v1/facts/{id}` | Fact Ledger: confirm, edit, delete | `user` |
| POST | `/v1/facts` | Add a manual fact (`confirmed` with `manual` provenance) | `user` |
| POST | `/v1/facts/bulk-confirm` | Bulk-confirm `pending` facts with confidence ≥ 0.9 or by ID list | `user` |
| GET | `/v1/facts/{id}/usages` | Résumés, letters and page that reference this fact | `user` |
| GET · POST | `/v1/glossary` | Personal glossary + system defaults / add an entry | `user` |
| PATCH · DELETE | `/v1/glossary/{id}` | Edit or delete an entry | `user` |

#### Analysis and Suggestion API

| Method | Path | Description | Access |
|---|---|---|---|
| POST | `/v1/resumes/{id}/analyses` | Analyze and score (optional: `target_job`) | `user` |
| GET | `/v1/resumes/{id}/analyses` | Past analyses with score and rubric version | `user` |
| GET | `/v1/analyses/{id}` | One analysis with findings | `user` |
| POST | `/v1/resumes/{id}/rewrites` | Rewrite selected paths | `user` |
| POST | `/v1/resumes/{id}/translations` | Translate to `en` or `fa` | `user` |
| GET | `/v1/resumes/{id}/suggestions` | Open (`pending`) suggestions with `fact_refs` | `user` |
| POST | `/v1/suggestions/{id}/decision` | Accept, reject or edit a suggestion | `user` |
| POST | `/v1/suggestions/{id}/answer` | User's answer to a question (e.g. a real number) → new fact with `user_answer` provenance | `user` |
| POST | `/v1/resumes/{id}/suggestions/bulk-decision` | Bulk accept or reject | `user` |
| POST | `/v1/suggestions/{id}/report` | "I did not say this" | `user` |

#### Job, Tailoring and Letter API

| Method | Path | Description | Access |
|---|---|---|---|
| POST | `/v1/job-snapshots` | Save a posting from text, URL or Jaryan ID and extract requirements | `user` |
| GET | `/v1/job-snapshots/{id}` | Saved posting with requirements | `user` |
| POST | `/v1/resumes/{id}/tailorings` | Tailor for a posting: `job.text`, `job.url`, `job.jaryan_job_id` (or `job_snapshot_id`) | `user` |
| GET | `/v1/resumes/{id}/tailorings` | Tailorings for a master résumé | `user` |
| GET | `/v1/tailorings/{id}` | Coverage report, diff and `needs_confirmation` | `user` |
| POST · GET · PATCH | `/v1/cover-letters` · `/v1/cover-letters/{id}` | Cover letter | `user` |
| DELETE | `/v1/cover-letters/{id}` | Delete letter | `user` |
| POST | `/v1/cover-letters/{id}/exports` | Export letter as PDF or DOCX | `user` |
| GET · POST | `/v1/outcomes` | Record and view the application outcome for each variant (after MVP) | `user` |

#### Template, Export and Task API

| Method | Path | Description | Access |
|---|---|---|---|
| GET | `/v1/templates` | Templates with ATS label | `public` |
| GET | `/v1/templates/{id}` | Template details, configurable options and sample image | `public` |
| POST · GET | `/v1/resumes/{id}/exports` · `/v1/exports/{id}` | Build PDF/DOCX (and TXT) export / status and signed URL | `user` |
| POST | `/v1/exports/{id}/link` | Fresh signed download URL (15 minutes) | `user` |
| DELETE | `/v1/exports/{id}` | Delete export | `user` |
| GET | `/v1/tasks` | User's recent tasks | `user` |
| GET | `/v1/tasks/{id}` | Async task status (JSON or SSE) | `user` |
| POST | `/v1/tasks/{id}/cancel` | Cancel queued task and release reserved quota | `user` |

#### Professional Page API

| Method | Path | Description | Access |
|---|---|---|---|
| GET · PUT | `/v1/pages/me` | Professional page | `user` |
| POST | `/v1/pages/me/publish` · `/v1/pages/me/unpublish` | Publish and unpublish | `user` |
| GET | `/v1/pages/me/preview` | Draft preview with a short-lived token | `user` |
| PATCH | `/v1/pages/me/username` | Change username (every 30 days) | `user` |
| GET | `/v1/usernames/{handle}/availability` | Username availability check | `user` |
| POST · PATCH · DELETE | `/v1/pages/me/portfolio-items` · `/v1/pages/me/portfolio-items/{id}` | Portfolio items | `user` |
| POST | `/v1/pages/me/portfolio-items/reorder` | New portfolio order | `user` |
| GET | `/v1/pages/me/stats` · `/v1/pages/me/messages` | Page stats and messages | `user` |
| PATCH · DELETE | `/v1/pages/me/messages/{id}` | Read, archive, mark spam / delete | `user` |
| POST | `/v1/pages/me/messages/{id}/block-sender` | Block sender | `user` |
| GET | `/v1/pages/me/qr` | Page QR (`svg` or `png`) | `user` |
| GET · PUT | `/v1/pages/me/badges` | Choose Tavan and Tik badges to display (after MVP) | `user` |
| POST | `/v1/pages/me/domains` | Add personal domain (after MVP) | `user` |
| GET · DELETE | `/v1/pages/me/domains/{id}` | DNS and TLS status / delete (after MVP) | `user` |
| POST | `/v1/pages/me/domains/{id}/verify` | Check TXT and CNAME record (after MVP) | `user` |
| GET | `/v1/pages/{id}` | Page URL and status for the `vitrin.page.published` consumer (e.g. `profiles` in Core) | `service` |

#### Share-Link API

| Method | Path | Description | Access |
|---|---|---|---|
| POST · DELETE | `/v1/share-links` · `/v1/share-links/{id}` | Create and revoke share link | `user` |
| GET | `/v1/share-links` | Links with view count and expiry | `user` |
| PATCH | `/v1/share-links/{id}` | Change expiry, download and first-view notification | `user` |
| GET | `/v1/share-links/{id}/comments` | Reviewer comments (after MVP) | `user` |
| PATCH | `/v1/comments/{id}` | Resolve or convert to suggestion (after MVP) | `user` |

#### Public Page and Link API

| Method | Path | Description | Access |
|---|---|---|---|
| GET | `/v1/public/pages/{username}` | Page data for `vitrin-pages` (cached) | `public` |
| POST | `/v1/public/pages/{username}/messages` · `/views` | Contact form (CAPTCHA and rate limit) and view beacon | `public` |
| POST | `/v1/public/pages/{username}/reports` | Report impersonation, spam or phishing | `public` |
| GET | `/v1/public/pages/{username}/resume` | Download link for the résumé the owner chose | `public` |
| GET | `/v1/public/share/{token}` | View a shared résumé | `link` |
| GET | `/v1/public/share/{token}/download` | Download URL, only with `allow_download` | `link` |
| POST | `/v1/public/share/{token}/comments` | Reviewer comment with "Sign in with Resana" (after MVP) | `link` + `user` |
| GET | `/v1/public/domains/{hostname}` | Personal-domain-to-page mapping | `service` |

#### User, Plan and Data API

| Method | Path | Description | Access |
|---|---|---|---|
| GET · PATCH | `/v1/me/settings` | User settings with `If-Match` | `user` |
| GET | `/v1/me/entitlements` | Plan, quotas and monthly usage | `user` |
| POST | `/v1/me/checkout` | Pay for "Vitrin Pro" or the "Tailoring pack" via `billing` and gateway link | `user` |
| GET | `/v1/me/connections` | GitHub status (from `integrations`) and Grants (`profile_sync`, `jooya_access`) | `user` |
| PUT · DELETE | `/v1/me/connections/{kind}` | Enable (connect link or `consent_url`) / disconnect and revoke | `user` |
| POST | `/v1/me/data-export` | Full data package (JSON `resume.v1`, facts, page and all PDFs) as an async task with a 24-hour link | `user` |
| DELETE | `/v1/me` | Delete all Vitrin data (the Resana account remains); sign-in newer than 10 minutes required | `user` |
| GET · POST | `/v1/profile-sync/diff` · `/v1/profile-sync/pull` · `/v1/profile-sync/push` | Sync with the Resana profile (after MVP) | `user` |

#### Operator API

| Method | Path | Description | Access |
|---|---|---|---|
| GET | `/v1/ops/reports` | Page abuse report queue (impersonation within 24 hours) | `ops` |
| POST | `/v1/ops/pages/{id}/suspend` | Suspend page with reason; purge CDN cache within 60 seconds | `ops` |
| POST | `/v1/ops/pages/{id}/restore` | Unsuspend | `ops` |
| POST | `/v1/ops/usernames/{handle}/reclaim` | Reclaim a name in established impersonation or trademark cases | `ops` |
| GET · POST | `/v1/ops/reserved-names` | Reserved names / add | `ops` |
| DELETE | `/v1/ops/reserved-names/{name}` | Remove from list | `ops` |
| GET | `/v1/ops/quality/reports` | "I did not say this" reports (finding code only, no personal text) | `ops` |
| POST | `/v1/ops/templates` | Upload a new template version | `ops` |
| POST | `/v1/ops/templates/{id}/publish` | Publish after visual test and `round_trip_score` | `ops` |

#### Request and Response Examples

**1. Autosave** — `PATCH /v1/resumes/res_01JB7A2K4M6P8R0T2V4X6Z8B0D` with `Content-Type: application/json-patch+json` and `If-Match: "41"`

```json
[
  {"op": "replace", "path": "/sections/experience/items/0/bullets/2/text/fa", "value": "زمان پاسخ API را با بازطراحی کش از ۸۰۰ به ۲۰۰ میلی‌ثانیه رساندم."},
  {"op": "replace", "path": "/sections/experience/items/0/bullets/2/text/translation_status", "value": "needs_review"}
]
```

Response `200 OK` with `ETag: "42"`:

```json
{
  "id": "res_01JB7A2K4M6P8R0T2V4X6Z8B0D",
  "revision": 42,
  "saved_at": "2026-10-01T08:14:03Z",
  "needs_review": [{"path": "/sections/experience/items/0/bullets/2/text/en", "reason": "source_changed"}],
  "unconfirmed_numbers": []
}
```

**2. Tailoring** — `POST /v1/resumes/res_01JB7A2K4M6P8R0T2V4X6Z8B0D/tailorings` with `Idempotency-Key`

```json
{"job": {"jaryan_job_id": "job_01JB5ZK8E2N4Q6S8U0W2Y4A6C8"}, "language": "en", "mode": "conservative"}
```

Response `202 Accepted`: `{"tailoring_id": "tlr_01JB7B3N5Q7S9U1W3Y5A7C9E1G", "task_id": "tsk_01JB7B3P7R9T1V3X5Z7B9D1F3H", "status": "queued"}`; after the task finishes, `GET /v1/tailorings/tlr_01JB7B3N5Q7S9U1W3Y5A7C9E1G`:

```json
{
  "id": "tlr_01JB7B3N5Q7S9U1W3Y5A7C9E1G",
  "master_id": "res_01JB7A2K4M6P8R0T2V4X6Z8B0D",
  "variant_id": "res_01JB7B4P6R8T0V2X4Z6B8D0F2H",
  "job_snapshot_id": "jsn_01JB7B2M4P6R8T0V2X4Z6B8D0F",
  "mode": "conservative",
  "coverage": {"have": ["Go", "PostgreSQL", "REST API design"], "maybe": ["Kafka"], "missing": ["Kubernetes"]},
  "changes_summary": ["Summary reordered for the remote backend role", "Three database-related bullets moved to the top of experience"],
  "needs_confirmation": [{"suggestion_id": "sug_01JB7B5Q7S9U1W3Y5A7C9E1G3J", "text": "Have you worked with Kafka in production?", "requirement": "Kafka"}],
  "status": "needs_user_input"
}
```

**3. Share link** — `POST /v1/share-links`

```json
{"target_id": "res_01JB7B4P6R8T0V2X4Z6B8D0F2H", "mode": "fixed_version", "expires_in_days": 7, "allow_download": true, "name": "For mentor"}
```

Response `201 Created` (the token is returned only this once and its hash is stored):

```json
{
  "id": "shl_01JB7C1M3P5R7T9V1X3Z5B7D9F",
  "url": "https://vitrin.resana.ai/r/Vt9xQ2mK7pL4sN8w",
  "version_id": "ver_01JB7B9R1T3V5X7Z9B1D3F5H7K",
  "expires_at": "2026-10-08T08:30:00Z",
  "allow_download": true,
  "view_count": 0
}
```

**Error** — exporting before answering the real-number questions:

```json
{
  "type": "https://vitrin.resana.ai/problems/unresolved-placeholders",
  "title": "Résumé still has unanswered questions",
  "status": 422,
  "detail": "Before exporting, answer the 2 questions about real numbers or remove those sentences.",
  "instance": "/api/v1/resumes/res_01JB7B4P6R8T0V2X4Z6B8D0F2H/exports",
  "code": "unresolved_placeholders",
  "trace_id": "7d1e0c4b9a2f4e51b8c3a6f0e2d4c9b1",
  "paths": ["/sections/experience/items/0/bullets/1", "/sections/projects/items/2/bullets/0"]
}
```

#### Error Codes

Every `type` is of the form `https://vitrin.resana.ai/problems/<slug>`.

| type | HTTP | When |
|---|---|---|
| `version-conflict` | 412 | Stale `If-Match` on autosave; `current_revision` for the merge view in the response |
| `file-too-large` | 413 | File over 10 MB or 10 pages, or ZIP over 50 MB |
| `unsupported-file` | 415 | A type other than PDF, DOCX, JPG, PNG or LinkedIn ZIP |
| `file-encrypted` | 422 | Encrypted PDF |
| `parse-failed` | 422 | Parse failed; raw text and manual entry offered |
| `github-not-connected` | 409 | No GitHub connection or revoked; `connect_url` in the response |
| `job-fetch-blocked` | 422 | Posting URL is not public, has no `JobPosting`, robots.txt disallows, or destination is internal (SSRF) |
| `fact-lock-failed` | 422 | AI output failed fact lock after two attempts; `blocked_paths` in the response; quota is not consumed |
| `unresolved-placeholders` | 422 | Export with placeholders or unanswered questions |
| `quota-exceeded` | 403 | Plan quota for analysis, rewrite, tailoring, import or share link |
| `entitlement-required` | 403 | DOCX, Pro template, non-expiring link, or first-view notification without Pro |
| `username-unavailable` | 409 | Name taken, reserved or invalid, or under 30 days since the last change (`retry_after`) |
| `page-suspended` | 403 | Page is suspended and publishing is not possible |
| `share-link-expired` | 410 | Link expired or revoked |
| `consent-required` | 403 | Profile sync or another product's access without a Grant; `consent_url` in the response |
| `page-incomplete` | 422 | Publishing a page with no username or no visible section |

#### Webhooks

Vitrin has no organizational customer or partner, so no outbound customer webhook is defined; other products consume public events (→ §9).

#### Rate Limits

| Category | Ceiling | Key |
|---|---|---|
| Autosave (`PATCH /v1/resumes/{id}`) | 120 per minute per résumé | User |
| AI tasks (analyze, rewrite, translate, tailor, letter) | 10 per minute and 3 concurrent, plus plan quota | User |
| File import · export | 10 per hour · 30 per hour | User |
| Public page read (`/v1/public/pages/*`) | Behind CDN; 600 per minute per IP to origin | IP |
| Contact form | 5 per day per sender, 50 per day per page, 20 per hour per IP | Sender / page / IP |
| View beacon | One per 30 minutes per visitor per page; the rest ignored | Daily hash |
| Share link | 60 views per minute and 10 downloads per hour | Token |
| Abuse report | 10 per day | IP |
| `usernames/availability` | 30 per minute | User |
| MCP tools | Same user ceiling + `agents` runtime budget | User |
| Operator | 600 per minute | User |

### MCP Tools

| Tool | What it does | Authority class |
|---|---|---|
| `analyze_resume` | Input: `resume_id` or `file_id`, optional `target_job` · Output: score, axis scores, top findings | `read` |
| `tailor_resume` | Input: `resume_id`, `job` (text/URL/Jaryan ID), `language`, `mode` · Output: `variant_id`, requirement coverage, change summary, `needs_confirmation[]` (facts only the user can confirm) | `write` |
| `export_resume` | Input: `resume_id` or `version_id`, `format`, `language`, `template_id` · Output: `export_id`, 15-minute signed URL, `round_trip_score` | `write` |
| `publish_page` | Input: `page_id`, `visibility` (`public`/`unlisted`), `indexable` · Output: URL | `outward` |
| `list_resumes` | List the user's master and derived variants with language, target posting and latest score | `read` |
| `create_cover_letter` | Cover letter with fact lock for a résumé and posting | `write` |
| `create_share_link` | Expiring share link for a résumé, e.g. for a mentor | `outward` |

An agent that calls `tailor_resume` never answers `needs_confirmation` itself; it must ask the user. Because `publish_page` has a public effect, it goes through the `agents` approval gate in Core.

#### Tool Inputs and Outputs

**`analyze_resume`** (`read`, scope `vitrin.resumes:read`)

| Input | Type | Required | Notes |
|---|---|---|---|
| `resume_id` · `file_id` | string | one of the two | Vitrin résumé, or a file in `files` parsed only for this analysis and kept at most 24 hours |
| `target_job` | object | no | `{text}`, `{url}` or `{jaryan_job_id}` |
| `language` | enum | no | `fa`/`en`; defaults to the résumé's primary language |

Output: `analysis_id`, `score`, `category_scores{ats,impact,completeness,consistency,length,language}`, `top_findings[{code,severity,path,message}]` (up to 5), `rubric_version`. Errors: `quota-exceeded`, `parse-failed`, `job-fetch-blocked`.

**`tailor_resume`** (`write`, scope `vitrin.resumes:write`)

| Input | Type | Required | Notes |
|---|---|---|---|
| `resume_id` | string | yes | Master résumé |
| `job` | object | yes | `{text}`, `{url}` or `{jaryan_job_id}` |
| `language` | enum | yes | `fa`/`en` |
| `mode` | enum | no | `conservative` (default) or `balanced` |

Output: `variant_id`, `tailoring_id`, `coverage{have[],maybe[],missing[]}`, `changes_summary[]`, `needs_confirmation[{suggestion_id,text,requirement}]`, `confirm_url` and `status` (`ready`/`needs_user_input`). Answers to the questions are recorded only from the Vitrin UI and by the user's own hand (`confirm_url`); there is no tool for answering on the agent's behalf. Errors: `job-fetch-blocked`, `quota-exceeded`, `fact-lock-failed`.

**`export_resume`** (`write`, scope `vitrin.exports:write`)

| Input | Type | Required | Notes |
|---|---|---|---|
| `resume_id` · `version_id` | string | one of the two | `resume_id` means the latest version |
| `format` | enum | yes | `pdf`/`docx`/`txt` |
| `language` | enum | yes | `fa`/`en` |
| `template_id` · `paper_size` | string · enum | no | Defaults from user settings |

Output: `export_id`, `url` (signed, 15 minutes), `round_trip_score`, `expires_at`. Errors: `unresolved-placeholders`, `entitlement-required` (DOCX or Pro template).

**`publish_page`** (`outward`, scope `vitrin.pages:write`) — input: `page_id` (required), `visibility` (`public`/`unlisted`, required), `indexable` (bool, default `false`). Output after execution: `url`, `status`, `published_at`. Errors: `page-suspended`, `username-unavailable` (username not set), `page-incomplete` (no visible section).
- **Approval card:** final URL, `visibility` and `indexable`, sections and fields that will become public with warnings for photo, city, contact form and résumé download button, diff against the currently published version and a "first publish" label.
- **Outside my autonomy ceiling:** `{"status": "pending_approval", "approval_id": "apr_01JB7D2K…"}`; execution only after `core.approval.decided` with a positive decision; rejection or approval expiry changes nothing.

**`list_resumes`** (`read`) — input: `kind` (`master`/`variant`/`all`, default `all`), `limit`, `cursor`. Output: `items[{resume_id, title, kind, languages[], parent_id, target_job{title,employer}, updated_at, last_score}]`.

**`create_cover_letter`** (`write`, scope `vitrin.letters:write`) — input: `resume_id` (required), `job` or `tailoring_id` (one required), `language`, `tone` (`formal`/`friendly`), `length` (`short`/`standard`). Output: `cover_letter_id`, `body`, `fact_refs_count`, `needs_confirmation[]`, `confirm_url`. Consumes the "tailoring and letter" quota. Errors: `fact-lock-failed`, `quota-exceeded`.

**`create_share_link`** (`outward`, scope `vitrin.shares:write`) — input: `resume_id` or `version_id` (one required), `expires_in_days` (`1`/`7`/`30`/`90`, default 7), `allow_download` (default `false`), `purpose` (up to 100 characters, shown on the approval card; e.g. "Mentor review in Tajrobe"). Output after execution: `share_link_id`, `url`, `expires_at`.
- **Approval card:** which résumé, version and language, expiry, download permission, purpose, and a warning "anyone with this link can view the résumé."
- **Outside my autonomy ceiling:** `{"status": "pending_approval", "approval_id": "apr_…"}`; the link is created only after approval and its token is returned only to that agent run.

No Vitrin tool is `critical` and none returns `requires_human`; deleting a résumé or page, changing a Grant, connecting GitHub and payment are not available via MCP.

---

## 7. AI in the Product

| Feature | From Core | Prompt | Quality control |
|---|---|---|---|
| Previous résumé parsing | `documents` | — | Per-field F1 ≥ 0.9 on the golden set |
| Analysis and score | Deterministic checks (ATS layout, length, dates, contact info) + `ai` for bullet quality | `vitrin/analyze@v1` | Consistency: score spread ≤ 2 across 10 consecutive runs; human-judge correlation ≥ 0.8 |
| Bullet rewrite | `ai` | `vitrin/rewrite@v1` | Acceptance rate ≥ 55%; zero new claims |
| fa↔en translation | `ai` + terminology glossary + job titles from `skills` | `vitrin/translate@v1` | 100% glossary consistency; human score ≥ 4 of 5 |
| Tailoring for a posting | `skills` (requirement extraction) + `ai` (embedding and generation) | `vitrin/tailor@v1` | Zero unsupported entities in output |
| Cover letter | `ai` | `vitrin/cover_letter@v1` | Reference to at least two specific posting requirements; zero new claims |
| GitHub project draft | `ai` (for private repos, self-hosted model only) | `vitrin/github_project@v1` | Every claim has an evidence link |

**Fact Lock — the heart of trust in Vitrin**
1. The model sees only `confirmed` facts from the Fact Ledger and the posting text, and outputs JSON where every sentence has `fact_refs`.
2. Deterministic validator: entities in the generated text (company, title, date, degree, number, tool and skill) are extracted and matched against the Fact Ledger; numbers and dates must match exactly and skills are normalized from `skills`.
3. Entailment check: every sentence must follow from the referenced facts (NLI/LLM judge).
4. Any failure → one regeneration declaring the problematic item; if it fails again, that section is shown to the user with "this claim is not in your records" and does not enter the export.
5. A missing number is filled by a **question**, not a guess; the user's answer becomes a `Fact` with `user_answer` provenance. No placeholder (e.g. `[X%]`) enters the export — this is an export precondition.
6. A posting keyword enters the résumé only when the skill is in the facts or the user explicitly confirms it.

- **Fairness:** analysis never scores on university name, gender or the person's name, and never suggests adding a sensitive field; for the English version it suggests removing photo, date of birth and marital status with explanation, and for the Persian version it only gives neutral guidance.
- **Eval:** 400 résumés (200 Persian, 200 English; synthetic or with explicit consent and anonymized), 500 résumé/posting pairs for tailoring, a red-team set (e.g. a posting that says "add 10 years of experience"); automatically run before any change to a prompt or model in the `ai` registry.
- **Data:** PII masking in `ai` before any external model; self-hosted model prioritized for Persian text; use of résumés for model training only with explicit opt-in.

### Prompt List

IDs in the `ai` registry are `prompts/vitrin/<name>`; the short IDs in the table above (`vitrin/analyze@v1`, etc.) are the same with a version. No new version is published without passing the Eval threshold and the red-team set; every `Suggestion` retains the prompt ID and version.

| ID | Purpose | Input/Output | Eval and release threshold |
|---|---|---|---|
| `prompts/vitrin/analyze` (`@v1`) | Bullet and language quality | Résumé version + deterministic-check results ← findings with `code`, severity and path | Score spread ≤ 2 across 10 consecutive runs; human-judge correlation ≥ 0.8 |
| `prompts/vitrin/rewrite` (`@v1`) | Bullet rewrite | Bullet + `confirmed` facts ← two options with `fact_refs` + number question | Acceptance rate ≥ 55%; zero new claims over 500 samples |
| `prompts/vitrin/translate` (`@v1`) | fa↔en translation | Text + user and system glossary ← translation with term mapping | 100% glossary consistency; human score ≥ 4 of 5 |
| `prompts/vitrin/tailor` (`@v1`) | Tailoring for a posting | Master résumé + `JobSnapshot` ← order, selection and rewrite with `fact_refs` | Zero unsupported entities over 500 golden runs |
| `prompts/vitrin/cover_letter` (`@v1`) | Cover letter | Résumé + posting + tone and length ← text with `fact_refs` | Reference to at least two requirements; zero new claims |
| `prompts/vitrin/github_project` (`@v1`) | GitHub project draft | README, manifest, languages and the user's own commits ← project with evidence links | 100% of claims with evidence links |
| `prompts/vitrin/job_requirements` | Posting requirements | Posting text ← `requirements[{text, kind, skill_id}]` (`must`/`nice`) alongside `skills` extract | Requirement F1 ≥ 0.85; `must`/`nice` accuracy ≥ 0.8 |
| `prompts/vitrin/fact_check` | Fact-lock entailment judge | Sentence + referenced facts ← `{entailed, unsupported_spans[]}` | Unsupported-claim recall ≥ 0.98 on red-team; false rejection ≤ 10% |
| `prompts/vitrin/scratch_interview` | "Résumé from scratch" conversation | Step answers ← next question + proposed `pending` facts | Zero facts outside the answers; 90% of trial users reach the end without getting stuck |
| `prompts/vitrin/page_about` | Page "About me" draft | `confirmed` facts ← fa and en text with `fact_refs`, max 80 words | Zero new claims |
| `prompts/vitrin/message_spam` | Contact-form and page spam and phishing | Message or page text ← `{spam_probability, reasons[]}` | Precision ≥ 0.95 so real messages do not go to spam |

### Behavior When AI Is Unavailable

| Situation | Behavior |
|---|---|
| LLM unavailable | Editor, file import (`documents` parse), PDF/DOCX/TXT export, page and links work fully; analysis only with deterministic checks and labeled "basic analysis"; rewrite, translate, tailor and letter show "temporarily unavailable" and are queued only if the user taps "notify me when ready." |
| Fact-lock judge unavailable | No AI output reaches the user without passing both the deterministic validator **and** entailment; the task `failed`s and quota is not consumed. |
| `documents` parse unavailable | File import is queued up to 24 hours and the user can paste text. |
| Render unavailable | Last cached export of the same version and template; otherwise queued with a notification when ready. |
| `core.ai.budget_exceeded` | Only self-hosted models; free-user analysis becomes "basic analysis" until the next day. |
| Translation | Never replaced with a glossary-free translation; wait or manual translation. |

---

## 8. External Connections

| Connection | Allowed path | Rules and limits |
|---|---|---|
| LinkedIn | "Sign in with LinkedIn" in `identity` (identity basics only, not experience); experience **only** from the data-export file the user downloads from LinkedIn settings | No scraping and no automation on LinkedIn; the user adds the page link to LinkedIn themselves |
| GitHub | OAuth from the Token Vault in `integrations` with least privilege; only the user's own repos they selected | Per GitHub Acceptable Use Policies: never unsolicited messages, no data sale, no building profiles of others; disconnecting = immediate stop of reads |
| Behance, Dribbble, personal website | Only a link or official embed the user adds | No content extraction |
| Postings for tailoring | Pasted text; URL only if the page is public, has `JobPosting` and robots.txt allows it (server-side fetch with SSRF protection); Jaryan with `get_job` if connected | For LinkedIn and sites that disallow: "paste the posting text" |
| Personal domain (after MVP) | CNAME + automatic TLS certificate issuance | Domain ownership verified before activation |
| Word and LibreOffice | Standard OOXML DOCX | Automated visual test on both |

---

## 9. Integration with Resana Core and Other Products

### From Core

| Module | For what |
|---|---|
| `identity` | "Sign in with Resana" for the editor and MCP |
| `billing` | Free, "Vitrin Pro," credit pack; entitlements (`vitrin:tailorings_per_month`, `vitrin:docx_export`, `vitrin:page_badge_off`); usage reporting |
| `ai` | Analysis, rewrite, translate, tailor, letter, embedding; prompt and Eval registry |
| `documents` | Parse previous résumé and posting; build PDF/DOCX with Persian typography |
| `integrations` | GitHub connection (Token Vault) and repo-read connector |
| `skills` | Skill and job-title normalization; posting requirement extraction |
| `profiles` | Sync résumé with Resana profile with consent (after MVP) |
| `files` | Upload and virus scan, portfolio images, export storage and signed URL |
| `consent` | Grant for profile sync and another product's access (e.g. Jooya) to résumés, revocation, DSR result report (`POST /platform/v1/dsr/{id}/result`) |
| `comms` | Page message, import and task ready, share link, weekly report and page suspension notifications (← "Notifications" in §3) |
| `audit` | Record operator actions (page suspension, username reclaim, template publish) and Grant changes into `core.audit.ingest` |

### Events

| Event | Publish/Consume | Description |
|---|---|---|
| `vitrin.resume.created` | Publish | payload: `resume_id`, `owner_id`, `kind`, `languages[]`, `source` (`scratch`/`cv_import`/`linkedin_export`/`github`/`profile`). Consumers: `analytics` in Core; Jooya (optional) |
| `vitrin.resume.exported` | Publish | `data`: `resume_id`, `version_id`, `export_id`, `format`, `language`, `template_id`, `tailored_for` and `round_trip` (`passed`/`warning`); the numeric `round_trip_score` is read from `GET /v1/exports/{id}`. Consumers: Jooya (optional, for the application bundle), `analytics` |
| `vitrin.page.published` | Publish | `data`: `page_id`, `owner_id`, `visibility`, `indexable`, `languages[]`; the `url` (with username) is read from `GET /v1/pages/{id}`. Consumers: `profiles` in Core (optional: link the page on the Resana profile) |
| `vitrin.page.unpublished` | Publish | Removal, suspension or deletion of the page so the link is also removed from the Resana profile. `data`: `page_id`, `owner_id`, `reason` (`owner`/`suspended`/`account_deleted`). Consumers: `profiles` in Core (optional) |
| `core.user.deleted` · `core.dsr.requested` | Consume | Export or delete all Vitrin data and report the result |
| `core.consent.revoked` | Consume | Immediately stop profile sync or another product's access to résumés |
| `core.profile.updated` | Consume | If sync is on: "your profile changed; bring the changes?" (suggestion only) |
| `core.connection.revoked` | Consume | GitHub disconnected: stop reads; confirmed facts remain the user's |
| `core.file.scanned` · `core.document.parsed` · `core.document.rendered` | Consume | Continue async import and export tasks |
| `core.entitlement.changed` | Consume | Update quotas and usable templates |
| `core.profile.deleted` | Consume | Stop profile sync; Vitrin data remains the user's |
| `core.ai.budget_exceeded` | Consume | Reduced AI mode (← §7) |
| `tavan.badge.issued` · `tavan.badge.revoked` | Consume (optional) | Suggest adding the badge to the page (user opt-in only) / automatic removal of a revoked badge |
| `tik.credential.issued` · `tik.credential.revoked` | Consume (optional) | Same for the Tik verification badge |

```json
{"specversion": "1.0", "type": "vitrin.resume.exported", "source": "vitrin/vitrin-api", "id": "01JB7X...", "subject": "resume/res_01JB7B4P6R8T0V2X4Z6B8D0F2H",
 "time": "2026-10-01T08:31:12Z",
 "data": {"resume_id": "res_01JB7B4P6R8T0V2X4Z6B8D0F2H", "version_id": "ver_01JB7B9R1T3V5X7Z9B1D3F5H7K", "export_id": "exp_01JB7C4S6U8W0Y2A4C6E8G0J2L",
          "format": "pdf", "language": "en", "template_id": "ats-classic", "tailored_for": {"source": "jaryan", "ref": "job_01JB5ZK8E2N4Q6S8U0W2Y4A6C8"},
          "round_trip": "passed"}}
```

#### Event Content

Per README (§7), `data` has only IDs and enums; the page URL (which contains the username) and the numeric export score are read from the API with an authorization check. `subject` is `resume/<resume_id>` or `page/<page_id>` and `time` is the occurrence time. All are published with Outbox from `vitrin-api`.

| Event | `data` | Partition key | Typical consumers |
|---|---|---|---|
| `vitrin.resume.created` | `resume_id`, `owner_id`, `kind` (`master`/`variant`), `languages[]` (`fa`/`en`), `source` (`scratch`/`cv_import`/`linkedin_export`/`github`/`profile`/`text_paste`/`duplicate`/`tailoring`) | `resume_id` (topic `vitrin.resume`) | `analytics` in Core; Jooya (optional) |
| `vitrin.resume.exported` | `resume_id`, `version_id`, `export_id`, `format` (`pdf`/`docx`/`txt`), `language`, `template_id`, `tailored_for{source,ref}` (`source`: `jaryan`/`url`/`text`; `ref` is the Jaryan job ID or `JobSnapshot`), `round_trip` (`passed`/`warning`) | `resume_id` | Jooya (optional), `analytics` |
| `vitrin.page.published` | `page_id`, `owner_id`, `visibility` (`public`/`unlisted`), `indexable` (`true`/`false`), `languages[]` | `page_id` (topic `vitrin.page`) | `profiles` in Core (URL from `GET /v1/pages/{id}`) |
| `vitrin.page.unpublished` | `page_id`, `owner_id`, `reason` (`owner`/`suspended`/`account_deleted`) | `page_id` | `profiles` in Core |

**Consumed events** — the CloudEvent `id` is kept in `processed_events` for 7 days and duplicates are ignored.

| Event | Service | Idempotency key | Effect |
|---|---|---|---|
| `core.user.deleted` · `core.dsr.requested` | `vitrin-api` | `DsrRequest` ID | Export package or full deletion: résumés, facts, files in `files`, page with cache purge, links, messages; for account deletion `vitrin.page.unpublished` with `account_deleted`; report with `POST /platform/v1/dsr/{id}/result` within 72 hours |
| `core.consent.revoked` | `vitrin-api` | `grant_id` | Immediately stop profile sync or Jooya access; tokens depending on that Grant are rejected at once |
| `core.profile.updated` · `core.profile.deleted` | `vitrin-api` | `profile_id` + version | If sync is on, one "bring the changes?" suggestion (with a 1-hour delay for batching) / stop sync |
| `core.connection.revoked` | `vitrin-api`, `vitrin-import` | `connection_id` | Cancel queued GitHub tasks and stop any new call within 5 minutes |
| `core.file.scanned` · `core.document.parsed` · `core.document.rendered` | `vitrin-api` | `file_id` / document task ID | Advance the `ImportTask` and `Task` state machines |
| `core.entitlement.changed` | `vitrin-api` | Entitlement version | Quotas and plan-downgrade behavior (← §3) |
| `core.ai.budget_exceeded` | `vitrin-ai` | CloudEvent `id` | Reduced AI mode (← §7) |
| `tavan.badge.*` · `tik.credential.*` | `vitrin-api` | Badge ID + status | Only if the user has a page and the connection is on: suggest showing the new badge or automatically remove the revoked one |

### Other Products (All Optional)

| Product | What it adds | If absent |
|---|---|---|
| Core | Resana profile ↔ résumé (pull and push with diff); Vitrin page link on the profile | Vitrin works fully with its own data |
| Jaryan | Receive a job by ID for tailoring; a "tailor for this job" button in Jaryan | The user pastes the posting text |
| Jooya | Jooya uses `tailor_resume` and `export_resume` to build a tailored résumé with a Vitrin template | Jooya uses its own simple tailoring |
| Tavan and Tik | Skill and verified-credential badges on the page (`list_my_badges`, `list_my_credentials`) with user consent; a revoked badge is removed automatically with `tavan.badge.revoked` or `tik.credential.revoked` | The badges section is not displayed |
| Tajrobe | Send the résumé (share link or chosen version) for mentor review with user consent; the agent only via `create_share_link` and user approval; review link with comments after MVP | The user sends the share link themselves |

---

## 10. Privacy, Security and Responsible AI

- **Ownership:** the résumé and facts belong to the user; full export (JSON with `resume.v1` schema + all PDFs) and full deletion with one request.
- **Minimal public page:** default to city only, no phone, national ID, date of birth or address; email is hidden behind the contact form; photo optional and off by default; `noindex` option; page removal purges from CDN within 60 seconds.
- **Sensitive fields** (photo, date of birth, gender, marital status, military-service status, religion) are never mandatory, are never used in analysis or scoring, and are never sent to the Resana profile without explicit field-by-field selection.
- **Imports:** only professional files are read from the LinkedIn ZIP and the file is deleted within at most 24 hours; private GitHub repos are processed only with explicit opt-in and only with the self-hosted model.
- **Share link:** token as a hash, expiring, revocable, optional download; view count without identifying the viewer.
- **Abuse:** username policy (reserved and brand names), a report button on every page, impersonation response within 24 hours, no user-supplied JavaScript, outbound links with `rel="nofollow ugc"`, spam and phishing page detection.
- **Consent:** access by another product (e.g. Jooya) to résumés and profile sync only with a revocable Grant in `consent`.
- **Retention and DSR:** uploaded files until user deletion, render cache 30 days, only aggregate view stats; DSR within 72 hours.
- **Security:** RLS on `tenant_id`, 15-minute signed URLs, virus scan in `files`, SSRF protection on posting fetch, strict CSP and user-HTML sanitization in `vitrin-pages`, rate limiting on public APIs.
- **AI transparency:** every suggestion is labeled AI and never applied without user acceptance; translated text is labeled "machine translation" until reviewed.

---

## 11. MVP and Roadmap

| Phase | Time | Output |
|---|---|---|
| M0 | Weeks 1–4 | `resume.v1` schema, bilingual editor, import from previous résumé, 3 ATS templates, Persian/English PDF with round-trip |
| M1 | Weeks 5–8 | Analysis and score, rewrite with questions, translation, DOCX, LinkedIn export file, Fact Ledger |
| M2 | Weeks 9–12 | Tailoring for postings, cover letter, GitHub, public page, share links, plans, MCP — **public launch** |
| M3 | Months 4–6 | Resana profile sync, personal domain, more templates, academic CV, Tavan and Tik badges |

**MVP Acceptance Checklist**

- [ ] Two-column Persian DOCX → fact cards with p95 ≤ 60 seconds; per-field accuracy ≥ 90% on the golden set.
- [ ] Persian PDF: extracted text (`pdftotext` and `documents`) has correct logical order, ZWNJ preserved in 100% of test words, Persian digits, no missing glyphs.
- [ ] DOCX opens with correct RTL in Word (Windows and macOS) and LibreOffice (automated visual snapshot).
- [ ] `round_trip_score` ≥ 0.95 for all English ATS templates and ≥ 0.90 for Persian.
- [ ] Fact lock: zero unsupported entities across 500 golden tailoring runs, with human audit of 100 samples.
- [ ] No export is produced with placeholders (tested).
- [ ] Translation: 100% glossary consistency and human score ≥ 4 of 5 across 100 samples.
- [ ] LinkedIn ZIP: employment, education and skills map; a test verifies that no message or connection file remains in S3 or Postgres and that the ZIP is purged within 24 hours.
- [ ] GitHub: only selected repos are read; after `core.connection.revoked`, no new call is made within 5 minutes.
- [ ] Page publish is available at `vitrin.resana.ai/<username>` within 60 seconds; unpublish returns 410 within 60 seconds and purges CDN.
- [ ] `publish_page` from an agent does not publish without approval in Core (contract test).
- [ ] DSR deletion completes and is reported within 72 hours.
- [ ] Autosave on network loss: changes stay in the local queue and are recorded without loss after reconnection; concurrent editing in two tabs reaches the merge view (e2e).
- [ ] Version naming, comparison and restore work, and restore creates a new version; the base version of any export is never deleted.
- [ ] Editing a fact marks referencing sentences across all résumés, letters and the page as "needs review."
- [ ] "ي/ك" is unified on import and edit; a ZWNJ suggestion is never applied silently (tested).
- [ ] System paths (`app`, `api`, `r`, `ops`, …) and reserved names cannot be registered; a name change `301`-redirects the previous name for 180 days.
- [ ] Inbox: 5 messages per day per sender, CAPTCHA and spam folder; the page owner's email is in no public API response (tested).
- [ ] New-message and import-ready notifications arrive from `comms` and the "off" preference is respected.
- [ ] Share link: expiry, immediate revocation (410 within 60 seconds) and download only with `allow_download`.
- [ ] Reaching the plan ceiling returns `quota-exceeded` with a continuation path; AI failure or fact lock does not consume quota; plan downgrade deletes no data.
- [ ] TXT export, Latin file name and A4/Letter paper are correct in PDF and DOCX.
- [ ] `create_share_link` and `publish_page` from an agent return `pending_approval` outside the autonomy ceiling and no link is created or page published without approval (contract test).
- [ ] Accessibility: axe with no AA-level errors in the editor and the public page; full keyboard editing.
- [ ] `POST /v1/me/data-export` and `DELETE /v1/me` cover all entities and user files in `files` (table-by-table test); public events contain only IDs and enums.

---

## 12. Success Metrics and Revenue

**North Star:** "ready-to-send" résumés per week — exports with score ≥ 75, or a share link or published page. Target (hypothesis): 10,000 per week by month 6.

| KPI | Target |
|---|---|
| Activation: signups who export within 24 hours | ≥ 40% |
| Median time to first export (with previous résumé import) | ≤ 15 minutes |
| Average score improvement after suggestions | ≥ 20 points |
| Users who have exported in both languages | ≥ 30% |
| Published pages per 100 activated users | ≥ 20 |
| 90-day return (tailoring for the next posting) | ≥ 35% |
| Conversion to paid | ≥ 5% of activated users |
| Fabricated claims reported in exports | 0 |

| SLO | Target |
|---|---|
| `vitrin-api` / `vitrin-pages` availability | 99.9% / 99.95% |
| p95 autosave | under 300 ms |
| p95 analysis / tailoring and letter | under 20 s / under 45 s |
| p95 PDF export | under 8 s |
| p95 TTFB of the cached public page | under 200 ms |
| `vitrin-web` availability | 99.9% |
| p95 HTML preview | under 500 ms |
| p95 from résumé import to fact cards | under 60 s |
| p95 one-bullet rewrite · whole-résumé translation | under 8 s · under 60 s |
| Effect of page publish, unpublish and link revocation on CDN | 99% within 60 s |
| p95 contact-form submit | under 500 ms |
| Immediate message-notification delivery | 99% within 2 minutes |

| Plan | Price (hypothesis) | Includes |
|---|---|---|
| Free | 0 | One bilingual master résumé, 3 ATS templates, unlimited PDF, 3 analyses and 10 rewrites/translations per month, 2 trial tailorings, page with "built with Vitrin" badge |
| Vitrin Pro | 149,000 Toman/month · 990,000 Toman/year · 7.99 USD/month | All templates, DOCX, unlimited versions, tailoring and letters (fair use 60 per month), unlimited analysis, badge-free page with full stats, expiring share links, personal domain (after MVP) |
| Tailoring pack | 79,000 Toman | 10 tailorings + letters, no subscription |
| Student | 50% off Pro | With a university email |

Exact per-plan quotas (including up to 5 master résumés in Pro) and downgrade behavior are in "Quotas and Limits" (§3). Payment via `POST /platform/v1/checkout-sessions` in `billing`; price shown in Toman in the UI and Rial in the API; tailoring and export usage via `POST /platform/v1/usage` with idempotency key equal to the task ID.

---

## 13. Risks and Open Questions

| Risk | Impact | Mitigation |
|---|---|---|
| Model hallucination and fabricated claims | Trust and legal liability | Fact lock, deterministic validator, continuous Eval, "I did not say this" button |
| DOCX render differences across Word versions | Output quality | Visual test matrix; PDF as the default export |
| LinkedIn export structure change | Incomplete import | Versioned and resilient parser; fallback to résumé import |
| Impersonation, spam or phishing on `vitrin.resana.ai` | Domain reputation | Username policy, 24-hour takedown, no custom JS, optional Tik badge |
| Registering and renewing `.me` for an Iranian company may face registrar restrictions or sanctions | Loss of links | Pre-launch check; fallback `vitrin.resana.ai/<username>`; a redirect layer so a domain change is harmless |
| Competition from general chatbots and free templates | Slow growth | Differentiation in Persian typography, ATS, fact lock, bilingual and page |
| Cost of AI for free users | Unit economics | Quota, cache, self-hosted model |

**Open questions:** do Iranian employers see a single-column ATS template as "too simple"? (A/B test templates); real conversion rate in the Iranian market; photo policy in the Persian version for different roles; real demand for an academic CV in the first wave.

**Proposed changes to README**

- ✅ Applied: `consent` is added to Vitrin's Core modules: profile sync ("with consent"), a Grant for Jooya access to résumés, and DSR reporting (`POST /platform/v1/dsr/{id}/result`) are not possible without it; Jaryan and Jooya have it.
- `comms` (optional) for contact-form message notifications and weekly page reports; until then, only the in-Vitrin inbox.
- ✅ No longer needed: pages live on `vitrin.resana.ai` and follow the same `<product>.resana.ai` rule; there is no exception.
- Proposed: add `comms` (notifications) and `audit` (operator actions and Grant changes) to Vitrin's Core modules; this document already lists both under "From Core."
- Proposed: a new public event `vitrin.page.unpublished` (`page_id`, `owner_id`, `reason`) so a removed or suspended page's link is also removed from the Resana profile.
- Proposed: three new MCP tools — `list_resumes` (read), `create_cover_letter` (write) and `create_share_link` (outward) — added to Vitrin's MCP list in README.
- Proposed: the `data` of the `vitrin.resume.exported` and `vitrin.page.published` events is shrunk per the "IDs and status only" rule (`round_trip` instead of a numeric score; `url` from `GET /v1/pages/{id}`); `profiles` in Core must call this path for the page URL.

---

## Appendix A — Handbook Conformance Summary

This section records, for review, the concrete points where the original Vitrin specification was aligned to the engineering handbook. It is not part of the product spec.

| Area | Original spec | Handbook requirement | Resolution in this document |
|---|---|---|---|
| `vitrin-api` language | Go | Python 3.14 + FastAPI (handbook §3, §6) | Changed to Python 3.14 + FastAPI |
| `vitrin-render` | Go module | Python module inside the parent service (handbook §4) | Changed to a Python module inside `vitrin-api` |
| `vitrin-import`, `vitrin-ai` language | "Python worker" (unspecified framework) | Python 3.14 + FastAPI (handbook §6) | Specified as Python 3.14 + FastAPI workers |
| Frontend framework | "Next.js" (unspecified version) | Next.js 16 + React 19 + TypeScript 7 + Tailwind CSS 4 (handbook §3, §7) | Pinned to the handbook versions |
| Repository structure | Not described | `apps/`, `packages/`, `deploy/`, `docs/`, `prompts/`, `load/` (handbook §5) | Added §4 note and Appendix A note |
| Fonts | Vazirmatn | Vazirmatn + Sora, self-hosted, OFL (handbook §8.2) | Kept Vazirmatn, added Sora for Latin |
| Theme model | "Auto dark mode" | Light/dark via `data-theme="dark"` with `paper`/`ink-*` tokens (handbook §7.4, §8.1) | Aligned to handbook token model |
| JS budget | < 100 KB per page | < 170 KB per route gzip (handbook §7.8) | Kept Vitrin's tighter budget as an explicit product-specific constraint, noted against the handbook ceiling |
| MCP transport | "MCP host" | MCP on `/mcp`, Streamable HTTP (handbook §6.9) | Aligned |
| Testing | Not specified | pytest + Testcontainers + Schemathesis + Playwright + axe + k6 (handbook §9) | Implied by handbook, referenced in §4 and §11 |
| Docker | Not specified | Multi-stage, non-root UID 10001, multi-arch (handbook §10) | Implied by handbook |
| K8s / Helm | Not specified | Helm chart on `resana-service`, Argo CD (handbook §11–12) | Implied by handbook |
| Observability / security | Not specified | OTel, SLOs, Kyverno, cosign, SBOM (handbook §16–17) | Implied by handbook |
| `tenant_id` on entities | Not present | RLS on `tenant_id` (handbook §6.6) | Added to `Resume` entity in the data model |