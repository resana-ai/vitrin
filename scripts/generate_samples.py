"""Sample PDFs of the LaTeX layouts, with invented people. Needs pdflatex; run by hand, never by the product."""

from pathlib import Path
from typing import Any

from vitrin_ai.pipeline.resume_builder import ResumeBuilderPipeline
from vitrin_api.render.latex_renderer import LaTeXResumeRenderer

output_dir = Path("docs/media/resume-samples")
output_dir.mkdir(parents=True, exist_ok=True)
renderer = LaTeXResumeRenderer()


def person(name: str, title: str, city: str, summary: str, degree: str, school: str, skills: list[str]) -> dict[str, Any]:
    return {
        "basics": {
            "full_name": name,
            "headline": title,
            "summary": summary,
            "contacts": {"email": "sample@example.com", "location": city},
        },
        "education": [{"degree": degree, "institution": school}],
        "skills": skills,
    }


samples: list[dict[str, Any]] = [
    {
        "filename": "sample_1_classic_ats_blue",
        "content": person(
            "Sarah Jenkins",
            "Senior Cloud Architect",
            "Seattle",
            "Designs distributed cloud infrastructure and zero-trust Kubernetes platforms.",
            "B.S. in Computer Science",
            "University of Washington",
            ["Python", "Go", "Kubernetes", "Kafka", "AWS", "Docker"],
        ),
        "color": "0284C7",
        "font": "sans",
        "layout": "classic",
    },
    {
        "filename": "sample_2_modern_teal",
        "content": person(
            "Ali Rezaei",
            "Senior Backend Engineer",
            "Tehran",
            "Builds high-throughput services with Python, FastAPI and PostgreSQL.",
            "B.Sc. in Software Engineering",
            "University of Tehran",
            ["Python", "FastAPI", "Valkey", "PostgreSQL"],
        ),
        "color": "0F766E",
        "font": "serif",
        "layout": "modern",
    },
    {
        "filename": "sample_3_two_column_vitrin_slate",
        "content": person(
            "Amir Hosseini",
            "Platform Engineer",
            "Austin",
            "Automates cloud infrastructure and delivery pipelines.",
            "B.Sc. in IT",
            "Sharif University of Technology",
            ["Terraform", "AWS", "Linux", "Kubernetes"],
        ),
        "color": "243E36",
        "font": "mono",
        "layout": "two_column",
    },
]

for s in samples:
    print(f"Building {s['filename']}...")
    latex_data = ResumeBuilderPipeline.normalize_profile_to_latex(s["content"], language="en")
    pdf_bytes = renderer.render_pdf(
        latex_data, accent_color=s["color"], font_family=s["font"], layout_variant=s["layout"], language="en"
    )

    pdf_path = output_dir / f"{s['filename']}.pdf"
    pdf_path.write_bytes(pdf_bytes)
    print(f"Generated PDF: {pdf_path} ({len(pdf_bytes)} bytes)")

    png_bytes = renderer.render_preview_png(pdf_bytes)
    if png_bytes:
        png_path = output_dir / f"{s['filename']}.png"
        png_path.write_bytes(png_bytes)
        print(f"Generated PNG: {png_path} ({len(png_bytes)} bytes)")

print("All sample resumes generated successfully!")
