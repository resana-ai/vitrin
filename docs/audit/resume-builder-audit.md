# Vitrin Resume Builder Audit & Architecture Gap Report

**Audit Date:** 2026-11-14  
**Auditor:** Antigravity AI Engineering  
**Scope:** Resume Builder feature across `apps/api`, `apps/ai`, `apps/web`, and shared architecture.

---

## 1. Audit of Current Implementation

### 1.1 Generation Pipeline & Technology
- **Finding:** The current system generates **HTML and renders HTML to PDF** via headless browser automation; it does **not** generate LaTeX or compile via `pdflatex`.
- **Evidence:**
  - [`apps/api/src/vitrin_api/render/pdf_renderer.py:11-96`](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/api/src/vitrin_api/render/pdf_renderer.py#L11-L96): `HTMLTemplateRenderer` formats resume JSON into a context dictionary and renders Jinja2 HTML (`ats_classic.html`).
  - [`apps/api/src/vitrin_api/render/pdf_renderer.py:98-121`](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/api/src/vitrin_api/render/pdf_renderer.py#L98-L121): `PDFRenderer.render_pdf` launches Playwright with Microsoft Edge (`p.chromium.launch(channel="msedge", headless=True)`), injects the rendered HTML (`page.set_content(html_content)`), and outputs binary PDF bytes using `page.pdf(format=paper_size, print_background=True)`.
  - LaTeX tools (`pdflatex`, `xelatex`) are not utilized anywhere in the existing rendering stack.

### 1.2 Template Definition & Data Injection
- **Finding:** The template is defined as a static HTML file utilizing Jinja2 data injection.
- **Evidence:**
  - [`apps/api/src/vitrin_api/render/templates/ats_classic.html:1-252`](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/api/src/vitrin_api/render/templates/ats_classic.html#L1-L252): Contains Jinja2 loops and conditions (`{% for exp in experience %}`, `{{ basics.full_name }}`, `{% if exp.highlights %}`).
  - [`apps/api/src/vitrin_api/render/pdf_renderer.py:8-18`](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/api/src/vitrin_api/render/pdf_renderer.py#L8-L18): Loads `TEMPLATE_DIR / "templates"` with `jinja2.FileSystemLoader`.
  - No LaTeX template or parameterized layout definitions exist in the repository.

### 1.3 UI Profile & User Story Collection
- **Finding:** The frontend UI collects structured profile fields via manual forms and passes a resume ID to the export endpoint. It does **not** collect a freeform "user story" for generative document creation.
- **Evidence:**
  - [`apps/web/app/editor/components/BlockEditor.tsx:43-250`](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/web/app/editor/components/BlockEditor.tsx#L43-L250): Renders tabbed inputs for `basics` (full_name fa/en, headline fa/en, email, summary fa/en), `experience` (company, position, dates, highlights), and `skills` (name fa/en, level). Note: Education is not yet exposed in `BlockEditor.tsx`.
  - [`apps/web/app/editor/page.tsx:51-55`](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/web/app/editor/page.tsx#L51-L55): Uses `useAutosave` to persist structured JSON mutations to `/v1/resumes/{resume_id}` via `PATCH`.
  - [`apps/web/app/editor/components/ExportModal.tsx:23-33`](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/web/app/editor/components/ExportModal.tsx#L23-L33): Sends `{ resume_id, format, language, paper_size }` to `POST /v1/exports`. The backend (`apps/api/src/vitrin_api/api/v1/exports.py:44-66`) pulls `latest_version.content` from PostgreSQL.

### 1.4 Role of AI in the Pipeline
- **Finding:** AI is currently integrated solely for asynchronous quality scoring and text transformation, **not** for document creation or LaTeX generation ("nothing yet" in resume generation).
- **Evidence:**
  - [`apps/api/src/vitrin_api/api/v1/ai.py:45-93`](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/api/src/vitrin_api/api/v1/ai.py#L45-L93): `/v1/ai/analyze` invokes `ATSChecker` for rule-based and LLM ATS evaluation.
  - [`apps/api/src/vitrin_api/api/v1/ai.py:95-141`](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/api/src/vitrin_api/api/v1/ai.py#L95-L141): `/v1/ai/rewrite` calls `BulletRewriter` to refine individual bullet highlights against confirmed facts.
  - [`apps/api/src/vitrin_api/api/v1/ai.py:144-169`](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/api/src/vitrin_api/api/v1/ai.py#L144-L169): `/v1/ai/translate` provides bilingual translation for isolated text snippets.
  - No AI pipeline exists under `apps/ai/src/vitrin_ai/pipeline/` or `apps/api/` for turning a user story into a complete LaTeX resume.

### 1.5 Visual Preview & Customization Options
- **Finding:** The visual preview is a client-side HTML DOM representation, not a true PDF preview. Visual options (colors, fonts, layouts) are completely hardcoded and immutable by the user.
- **Evidence:**
  - [`apps/web/app/editor/components/LivePreview.tsx:17-107`](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/web/app/editor/components/LivePreview.tsx#L17-L107): Emits simulated Tailwind cards with fixed styles (`text-primary`, `text-accent-primary`, `font-sans`). The only interactive control is a language switch (`fa` vs `en`).
  - [`apps/api/src/vitrin_api/render/templates/ats_classic.html:35-45`](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/api/src/vitrin_api/render/templates/ats_classic.html#L35-L45): Palette is hardcoded (e.g. `#243E36` sidebar, `#0F172A` text), font is hardcoded (`Vazirmatn`), and layout is fixed to a 32%/68% split.
  - [`apps/web/app/editor/components/ExportModal.tsx:64-153`](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/web/app/editor/components/ExportModal.tsx#L64-L153): Only exposes format (pdf/docx), language (fa/en), and paper size (A4/Letter). No accent color picker, font selector, or layout chooser exists.

### 1.6 Actual Outputs, Endpoints & Storage
- **Finding:** Exports are generated synchronously in memory and streamed via HTTP. No PDF files are persisted to filesystem storage or object storage.
- **Evidence:**
  - [`apps/api/src/vitrin_api/api/v1/exports.py:34-91`](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/api/src/vitrin_api/api/v1/exports.py#L34-L91): `POST /v1/exports` saves an `Export` record with `file_path=None`.
  - [`apps/api/src/vitrin_api/api/v1/exports.py:93-140`](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/api/src/vitrin_api/api/v1/exports.py#L93-L140): `GET /v1/exports/{export_id}` renders the PDF on demand into memory (`data = await pdf_renderer.render_pdf(...)`) and returns a streaming `Response(content=data, media_type="application/pdf", headers={"Content-Disposition": 'attachment; filename="..."'})`.

---

## 2. Target Design vs Current Implementation Gap

| Dimension | Intended Target Design | Current Implementation | Severity |
|---|---|---|:---:|
| **Output Engine** | LaTeX source compiled to high-res PDF via `pdflatex` | HTML rendered to PDF via Playwright/Edge | **HIGH** |
| **Base Template** | Parameterized canonical base template in `templates/resume/` (`accent_color`, `font_family`, `layout_variant`, `section_order`) | Fixed HTML template `ats_classic.html` | **HIGH** |
| **User Customization** | UI panel for selecting accent color, font family, layout variant (classic/modern/two_column), and section order | Only format (PDF/DOCX), language (fa/en), and paper size | **HIGH** |
| **AI Generation** | AI injects user story into chosen LaTeX template using LiteLLM `chat-default` | None; purely deterministic Jinja2 HTML injection | **HIGH** |
| **Visual Preview** | Real-time live PDF / high-res page preview before download | Approximate DOM/React mock in `LivePreview.tsx` | **MEDIUM** |
| **AI Prompt Suite (SAI-05)** | Prompt package in `prompts/vitrin/resume_build/` (`prompt.md`, `golden.jsonl`, `eval.py`) | Missing for resume generation | **HIGH** |
| **Fallback Path** | `AI_SIMPLE_FALLBACK` compiles clean template without AI rewrites if LiteLLM is unreachable | Fallback returns raw HTML when Edge fails | **MEDIUM** |

---

## 3. Required Rebuild Plan
1. **Templates (`templates/resume/`):**
   - Produce canonical `base_resume.tex.jinja` parameterized by `accent_color`, `font_family`, `layout_variant`, and `section_order`.
   - Document parameter schema in `templates/resume/README.md`.
2. **AI Pipeline & Prompt Suite:**
   - Create `prompts/vitrin/resume_build/prompt.md`, `golden.jsonl`, and `eval.py`.
   - Implement `ResumeBuilderPipeline` in `apps/ai/src/vitrin_ai/pipeline/resume_builder.py` calling LiteLLM `chat-default` with deterministic fallback.
3. **Backend Rendering Engine:**
   - Implement `LaTeXResumeRenderer` in `apps/api/src/vitrin_api/render/latex_renderer.py` compiling via `pdflatex`.
   - Wire `/v1/exports` to accept visual customization parameters and support inline PDF preview.
4. **Frontend Customization Panel:**
   - Add customization controls (accent color, font family, layout variant, user story prompt) and live embedded PDF preview to `apps/web/app/editor/`.
5. **Sample Outputs & Quality Verification:**
   - Generate sample PDFs covering all variants in `docs/media/resume-samples/`.
