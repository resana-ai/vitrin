# Canonical LaTeX Resume Template (`templates/resume/base_resume.tex.jinja`)

This directory houses Vitrin's canonical LaTeX resume template engine, powered by Jinja2 delimiters and compiled into print-ready, high-resolution PDFs via `pdflatex`.

---

## 1. Parameters & Visual Customization

The template `base_resume.tex.jinja` is fully parameterized with the following visual options:

| Parameter | Type | Default | Accepted Values / Description |
|---|---|---|---|
| `accent_color` | string (HEX) | `"0284C7"` | Accent color for headings, titles, rules, and links (e.g., `0284C7`, `0F766E`, `243E36`, `4338CA`, `BE123C`). Leading `#` is automatically stripped. |
| `primary_color` | string (HEX) | `"0F172A"` | Primary text color for candidate name and section titles. |
| `secondary_color` | string (HEX) | `"334155"` | Secondary text color for summaries, descriptions, and body text. |
| `font_family` | string | `"sans"` | Typography family:<br>• `"sans"`: Modern Latin Modern Sans (`\sfdefault`)<br>• `"serif"`: Executive Latin Modern Serif (`\rmdefault`)<br>• `"mono"`: Technical / Developer Monospace (`\ttdefault`) |
| `layout_variant` | string | `"classic"` | Resume layout structure:<br>• `"classic"`: Single-column ATS-optimized layout with divider rules<br>• `"modern"`: Single-column layout with modern accent color bars and tags<br>• `"two_column"`: Asymmetric 2-column layout with left sidebar (photo, contact, skills, education) and main content area |
| `section_order` | list[str] | `["summary", "experience", "education", "skills", "projects", "certifications", "languages"]` | Custom ordering of resume sections. Sections not present in data are automatically skipped. |

---

## 2. Data Schema

The template consumes standard resume data adhering to `resume.v1` schema:

```json
{
  "personal": {
    "name": "Jane Doe",
    "title": "Lead Software Engineer",
    "email": "jane@example.com",
    "phone": "+1 555 019 2834",
    "location": "San Francisco, CA",
    "linkedin": "linkedin.com/in/janedoe",
    "github": "github.com/janedoe",
    "website": "janedoe.dev",
    "photo": "optional/path/to/avatar.png",
    "summary": "Proven software leader specializing in distributed systems..."
  },
  "experience": [
    {
      "title": "Senior Backend Engineer",
      "company": "Tech Corp",
      "location": "San Francisco, CA",
      "start_date": "2021",
      "end_date": "Present",
      "highlights": [
        "Architected microservices handling 50k RPS.",
        "Cut database latency by 40% with Redis caching."
      ],
      "technologies": ["Python", "FastAPI", "Docker", "PostgreSQL"]
    }
  ],
  "education": [
    {
      "degree": "B.S. in Computer Science",
      "institution": "Columbia University",
      "location": "New York, NY",
      "start_date": "2015",
      "end_date": "2019",
      "gpa": "3.9 / 4.0",
      "details": ["Dean's List 2017-2019"]
    }
  ],
  "skills": [
    {
      "category": "Languages",
      "items": ["Python", "TypeScript", "Go", "SQL"]
    },
    {
      "category": "Cloud & DevOps",
      "items": ["AWS", "Docker", "Kubernetes", "Terraform"]
    }
  ],
  "projects": [
    {
      "name": "CloudRouter",
      "link": "github.com/janedoe/cloudrouter",
      "description": "High performance proxy written in Go.",
      "technologies": ["Go", "Docker"]
    }
  ],
  "certifications": [
    "AWS Certified Solutions Architect"
  ],
  "languages": [
    {"name": "English", "proficiency": "Native"}
  ]
}
```

---

## 3. Delimiters & Escaping

The template utilizes LaTeX-friendly Jinja2 delimiters to avoid conflicts with TeX control sequences:
- Blocks: `\BLOCK{ ... }`
- Variables: `\VAR{ ... }`
- Comments: `\#{ ... }`

All user-provided text is sanitized and LaTeX-escaped (handling `&`, `%`, `$`, `#`, `_`, `{`, `}`, `~`, `^`, `\`) prior to rendering.

---

## 4. Compilation Commands

```powershell
# Compile generated LaTeX document
pdflatex -interaction=nonstopmode -output-directory <out_dir> <tex_file>

# Generate high-resolution preview image (page 1)
pdftoppm -png -r 150 -f 1 -l 1 <pdf_file> <preview_prefix>
```
