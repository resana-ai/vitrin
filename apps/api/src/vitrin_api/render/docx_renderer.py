"""The résumé as a Word file: the same words, order, colour and photo as the page, in Word's own styles.

One column on purpose. People open this file to edit it, and the systems of employers read it.
"""

import base64
import io
from typing import Any

import docx
from docx.enum.text import WD_TAB_ALIGNMENT
from docx.opc.constants import RELATIONSHIP_TYPE
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Mm, Pt, RGBColor
from docx.text.run import Run

from vitrin_api.render.design import Design, readable
from vitrin_api.render.document import prepare

_GREY = RGBColor(0x5B, 0x64, 0x72)
_FONTS = {"fa": "Vazirmatn", "en": "Calibri"}
_PAPER = {"A4": (210.0, 297.0), "Letter": (215.9, 279.4)}


class DOCXRenderer:
    def render_docx(
        self,
        resume: dict[str, Any],
        language: str = "fa",
        *,
        design: Design | None = None,
        photo: str | None = None,
    ) -> bytes:
        page = prepare(resume, language, design=design, photo=photo)
        d: Design = page["d"]
        self.rtl, self.font = page["language"] == "fa", _FONTS[page["language"]]
        self.size, self.air = d.text_size / 100, d.spacing / 100
        self.accent = RGBColor.from_string(readable(d.accent)[1:].upper())
        self.doc = docx.Document()
        self._styles()
        sheet = self.doc.sections[0]
        width, height = _PAPER[d.paper]
        sheet.page_width, sheet.page_height = Mm(width), Mm(height)
        for side in ("left_margin", "right_margin", "top_margin", "bottom_margin"):
            setattr(sheet, side, Mm(d.margin))
        self.end = Mm(width - 2 * d.margin)

        basics, comma = page["basics"], page["comma"]
        if basics["photo"]:
            self.doc.add_paragraph().add_run().add_picture(
                io.BytesIO(base64.b64decode(basics["photo"].split(",", 1)[1])), width=Mm(27)
            )
        self._line(basics["full_name"], style="Title")
        if basics["headline"]:
            self._line(basics["headline"], size=11.5, color=self.accent)
        self._contacts(basics["contacts"])
        for section in page["sections"]:
            self._line(section["title"], style="Heading 1")
            if section["kind"] == "text":
                self._line(section["text"])
            elif section["kind"] == "words":
                words = (f"{w['name']} ({w['level']})" if w["level"] else w["name"] for w in section["items"])
                self._line(comma.join(words))
            else:
                for item in section["items"]:
                    self._entry(item, comma)
        if self.rtl:
            for para in self.doc.paragraphs:
                self._right_to_left(para)
        out = io.BytesIO()
        self.doc.core_properties.title = basics["full_name"]
        self.doc.core_properties.author = basics["full_name"]
        self.doc.core_properties.comments = ""
        self.doc.save(out)
        return out.getvalue()

    def _styles(self) -> None:
        for name, size, bold, color, before, after in (
            ("Normal", 10, False, None, 0, 2),
            ("Title", 20, True, None, 0, 2),
            ("Heading 1", 12, True, self.accent, 10, 3),
            ("Heading 2", 10.5, True, None, 5, 1),
            ("List Bullet", 10, False, None, 0, 1),
        ):
            style = self.doc.styles[name]
            style.font.name, style.font.size = self.font, Pt(size * self.size)
            style.font.bold, style.font.italic = bold, False
            style.font.color.rgb = color or RGBColor(0x1C, 0x23, 0x30)
            fonts = style.element.get_or_add_rPr().get_or_add_rFonts()
            for theme in ("asciiTheme", "hAnsiTheme", "cstheme", "eastAsiaTheme"):
                fonts.attrib.pop(qn(f"w:{theme}"), None)
            for script in ("ascii", "hAnsi", "cs"):  # cs is the one Word uses for Persian
                fonts.set(qn(f"w:{script}"), self.font)
            style.paragraph_format.space_before = Pt(before * self.air)
            style.paragraph_format.space_after = Pt(after * self.air)
        border = self.doc.styles["Title"].element.pPr.find(qn("w:pBdr"))
        if border is not None:
            self.doc.styles["Title"].element.pPr.remove(border)

    def _line(
        self, text: str, *, style: str | None = None, size: float | None = None, color: RGBColor | None = None
    ) -> Any:
        para = self.doc.add_paragraph(style=style)
        run = para.add_run(text)
        if size:
            run.font.size = Pt(size * self.size)
        if color:
            run.font.color.rgb = color
        return para

    def _contacts(self, contacts: list[dict[str, str]]) -> None:
        if not contacts:
            return
        para = self.doc.add_paragraph()
        for index, contact in enumerate(contacts):
            if index:
                para.add_run("  |  ")
            if contact["href"]:
                self._link(para, contact["text"], contact["href"])
            else:
                para.add_run(contact["text"])

    def _link(self, para: Any, text: str, href: str) -> None:
        link = OxmlElement("w:hyperlink")
        link.set(qn("r:id"), para.part.relate_to(href, RELATIONSHIP_TYPE.HYPERLINK, is_external=True))
        run = para.add_run(text)
        run.font.color.rgb = self.accent
        link.append(run._r)
        para._p.append(link)

    def _entry(self, item: dict[str, Any], comma: str) -> None:
        para = self.doc.add_paragraph(style="Heading 2")
        para.add_run(item["title"] or item["org"])
        if item["title"] and item["org"]:
            para.add_run(comma + item["org"]).font.bold = False
        if item["dates"]:
            # Word counts a right-to-left line from its right edge, so the far end is the same number
            para.paragraph_format.tab_stops.add_tab_stop(self.end, WD_TAB_ALIGNMENT.RIGHT)
            when = para.add_run("\t" + item["dates"])
            when.font.bold, when.font.color.rgb, when.font.size = False, _GREY, Pt(9 * self.size)
        if item["text"]:
            self._line(item["text"])
        for point in item["points"]:
            self._line(point, style="List Bullet")
        if item["url"]:
            self._link(self.doc.add_paragraph(), item["address"], item["url"])

    def _right_to_left(self, para: Any) -> None:
        """Real direction, not only alignment: Word then orders mixed text, bullets and brackets correctly."""
        para._p.get_or_add_pPr().insert_element_before(
            OxmlElement("w:bidi"), "w:adjustRightInd", "w:snapToGrid", "w:spacing", "w:ind", "w:jc", "w:rPr"
        )
        for element in para._p.iter(qn("w:r")):
            Run(element, para).font.rtl = True
