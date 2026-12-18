"""LaTeX resume template rendering and pdflatex compilation engine.

Not used by the API, whose PDFs Core renders (it handles Persian; pdflatex does not). It serves
``scripts/generate_samples.py``.

Compiles parameterized LaTeX resumes into high-resolution PDFs with support for
custom accent colors, typography (sans/serif/mono), layout variants (classic/modern/two_column),
and dynamic section re-ordering.
"""

from __future__ import annotations

import logging
import re
import shutil
import subprocess
import tempfile
from pathlib import Path
from typing import Any

import jinja2

logger = logging.getLogger(__name__)

# Search for templates directory
ROOT_DIR = Path(__file__).resolve().parent.parent.parent.parent.parent
TEMPLATE_DIR = ROOT_DIR / "templates" / "resume"
SECTIONS = ("summary", "experience", "education", "skills", "projects", "certifications", "languages")


def latex_escape(text: str) -> str:
    """Escapes LaTeX special characters in user text."""
    if not isinstance(text, str):
        return str(text)

    conv = {
        "&": r"\&",
        "%": r"\%",
        "$": r"\$",
        "#": r"\#",
        "_": r"\_",
        "{": r"\{",
        "}": r"\}",
        "~": r"\textasciitilde{}",
        "^": r"\textasciicircum{}",
        "\\": r"\textbackslash{}",
    }
    regex = re.compile("|".join(re.escape(k) for k in conv))
    return regex.sub(lambda match: conv[match.group()], text)


def latex_url(text: str) -> str:
    """An address without any character that means something to TeX beyond the underscore."""
    return re.sub(r"[^A-Za-z0-9_.:/@+=?,-]", "", text.replace("\\", "/"))


def sanitize_data_for_latex(data: Any, key_path: str = "") -> Any:
    """Recursively escape strings for LaTeX while reducing addresses to safe characters."""
    if isinstance(data, dict):
        new_dict: dict[str, Any] = {}
        for k, v in data.items():
            current_path = f"{key_path}.{k}" if key_path else k
            if k in ("link", "website", "linkedin", "github", "email", "url"):
                if isinstance(v, str):
                    new_dict[k] = latex_url(v)
                else:
                    new_dict[k] = v
            else:
                new_dict[k] = sanitize_data_for_latex(v, current_path)
        return new_dict
    elif isinstance(data, list):
        return [sanitize_data_for_latex(item, key_path) for item in data]
    elif isinstance(data, str):
        return latex_escape(data)
    else:
        return data


class LaTeXResumeRenderer:
    """Renders parameterized LaTeX resumes and compiles to PDF via pdflatex."""

    def __init__(self, template_dir: Path | None = None) -> None:
        self.template_dir = template_dir or TEMPLATE_DIR
        if not self.template_dir.exists():
            # Fallback path discovery
            alt_path = Path.cwd() / "templates" / "resume"
            if alt_path.exists():
                self.template_dir = alt_path

        self.env = jinja2.Environment(
            block_start_string=r"\BLOCK{",
            block_end_string=r"}",
            variable_start_string=r"\VAR{",
            variable_end_string=r"}",
            comment_start_string=r"\#{",
            comment_end_string=r"}",
            line_statement_prefix="%%",
            line_comment_prefix="%#",
            trim_blocks=True,
            lstrip_blocks=True,
            autoescape=False,  # noqa: S701 - LaTeX template; data escaped via sanitize_data_for_latex
            loader=jinja2.FileSystemLoader(str(self.template_dir)),
        )

    def render_latex(
        self,
        resume_data: dict[str, Any],
        accent_color: str = "0284C7",
        font_family: str = "sans",
        layout_variant: str = "classic",
        section_order: list[str] | None = None,
        language: str = "en",
    ) -> str:
        """Render parameterized LaTeX template with sanitized resume data."""
        # Clean hex color string
        clean_color = accent_color.lstrip("#") if accent_color else "0284C7"
        if not re.match(r"^[0-9a-fA-F]{6}$", clean_color):
            clean_color = "0284C7"

        # Normalize layout
        valid_layouts = ("classic", "modern", "two_column")
        chosen_layout = layout_variant if layout_variant in valid_layouts else "classic"

        # Normalize font
        valid_fonts = ("sans", "serif", "mono")
        chosen_font = font_family if font_family in valid_fonts else "sans"

        chosen_order = [section for section in section_order or SECTIONS if section in SECTIONS]

        # a path or address from a résumé is never opened, so there is no photo
        resume_data = {**resume_data, "personal": {**(resume_data.get("personal") or {}), "photo": ""}}

        # Sanitize data
        sanitized = sanitize_data_for_latex(resume_data)

        template = self.env.get_template("base_resume.tex.jinja")
        return template.render(
            **sanitized,
            accent_color=clean_color,
            font_family=chosen_font,
            layout_variant=chosen_layout,
            section_order=chosen_order,
            language=language,
        )

    def compile_pdf(self, tex_source: str, passes: int = 1) -> bytes:
        """Compile raw LaTeX string into PDF binary bytes using pdflatex."""
        pdflatex_cmd = shutil.which("pdflatex")
        if not pdflatex_cmd:
            miktex_bin = Path(r"C:\Program Files\MiKTeX\miktex\bin\x64\pdflatex.exe")
            if miktex_bin.exists():
                pdflatex_cmd = str(miktex_bin)
            else:
                raise RuntimeError("pdflatex binary not found on system PATH")

        with tempfile.TemporaryDirectory() as tmp_dir:
            tex_file = Path(tmp_dir) / "resume.tex"
            pdf_file = Path(tmp_dir) / "resume.pdf"
            tex_file.write_text(tex_source, encoding="utf-8")

            for pass_num in range(passes):
                res = subprocess.run(  # noqa: S603
                    [
                        pdflatex_cmd,
                        "-interaction=nonstopmode",
                        "-no-shell-escape",
                        f"-output-directory={tmp_dir}",
                        str(tex_file),
                    ],
                    capture_output=True,
                    text=True,
                    cwd=tmp_dir,
                    timeout=60,
                )
                if res.returncode != 0:
                    log_file = Path(tmp_dir) / "resume.log"
                    log_tail = ""
                    if log_file.exists():
                        lines = log_file.read_text(encoding="latin1", errors="ignore").splitlines()
                        err_lines = [line for line in lines if line.startswith("!") or "Error" in line]
                        log_tail = "\n".join(err_lines[-10:]) if err_lines else "\n".join(lines[-25:])
                    raise RuntimeError(f"LaTeX compilation failed (pass {pass_num + 1}):\n{log_tail or res.stdout[-800:]}")

            if not pdf_file.exists():
                raise RuntimeError("PDF file was not produced by pdflatex")

            return pdf_file.read_bytes()

    def render_pdf(
        self,
        resume_data: dict[str, Any],
        accent_color: str = "0284C7",
        font_family: str = "sans",
        layout_variant: str = "classic",
        section_order: list[str] | None = None,
        language: str = "en",
        passes: int = 1,
    ) -> bytes:
        """End-to-end rendering: converts data to LaTeX source and compiles to PDF."""
        tex_source = self.render_latex(
            resume_data=resume_data,
            accent_color=accent_color,
            font_family=font_family,
            layout_variant=layout_variant,
            section_order=section_order,
            language=language,
        )
        # Two-column layout requires 2 passes for TikZ overlay coordinates
        effective_passes = 2 if layout_variant == "two_column" else passes
        return self.compile_pdf(tex_source, passes=effective_passes)

    def render_preview_png(self, pdf_bytes: bytes, dpi: int = 150) -> bytes | None:
        """Render page 1 of PDF bytes to PNG preview using pdftoppm."""
        pdftoppm_cmd = shutil.which("pdftoppm")
        if not pdftoppm_cmd:
            miktex_ppm = Path(r"C:\Program Files\MiKTeX\miktex\bin\x64\pdftoppm.exe")
            if miktex_ppm.exists():
                pdftoppm_cmd = str(miktex_ppm)
            else:
                return None

        with tempfile.TemporaryDirectory() as tmp_dir:
            pdf_path = Path(tmp_dir) / "document.pdf"
            pdf_path.write_bytes(pdf_bytes)
            prefix = Path(tmp_dir) / "preview"

            res = subprocess.run(  # noqa: S603
                [
                    pdftoppm_cmd,
                    "-png",
                    "-r",
                    str(dpi),
                    "-f",
                    "1",
                    "-l",
                    "1",
                    str(pdf_path),
                    str(prefix),
                ],
                capture_output=True,
                text=True,
                cwd=tmp_dir,
            )
            if res.returncode == 0:
                gen_file = Path(tmp_dir) / "preview-1.png"
                if gen_file.exists():
                    return gen_file.read_bytes()
        return None
