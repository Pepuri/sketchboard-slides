"""Check Hybrid font preservation with synthetic SVG and DrawingML only."""
from pathlib import Path
import sys
import unittest

from lxml import etree as ET

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / ".agents/skills/sketchboard-slides/scripts"))
from finish_native_ink import A, P, NS, _apply_hybrid_fonts, _set_typefaces


def svg(*labels):
    text = "".join(f'<text id="{name}" font-family="{fonts}">Book 42</text>'
                   for name, fonts in labels)
    return ET.fromstring(f'<svg xmlns="http://www.w3.org/2000/svg">'
                         f'<defs><text id="label-def">Symbol</text></defs>'
                         f'<svg><text id="label-logo">Artwork</text></svg>'
                         f'<g id="ink-0001-fade">{text}</g></svg>')


def slide(*names):
    shapes = "".join(f"""
        <p:sp><p:nvSpPr><p:cNvPr name="{name}"/></p:nvSpPr>
        <p:txBody><a:p>
        <a:pPr><a:defRPr/></a:pPr>
        <a:r><a:rPr sz="2400"><a:latin typeface="+mn-lt"/>
        <a:ea typeface="Malgun Gothic"/><a:cs typeface="Arial"/></a:rPr>
        <a:t>Book 42</a:t></a:r>
        <a:endParaRPr><a:cs typeface="Arial"/></a:endParaRPr>
        </a:p></p:txBody></p:sp>""" for name in names)
    return ET.fromstring(f'<p:sld xmlns:p="{P}" xmlns:a="{A}"><p:grpSp>{shapes}</p:grpSp></p:sld>')


class HybridFonts(unittest.TestCase):
    title = ("label-title", "Arial, Malgun Gothic")
    note = ("label-note", "Segoe Print, Nanum Pen Script, Malgun Gothic")

    def check_faces(self, shape, latin, ea):
        for tag in ("rPr", "defRPr", "endParaRPr"):
            props = shape.find(".//a:" + tag, NS)
            self.assertEqual([ET.QName(child).localname for child in props][:2], ["latin", "ea"])
            self.assertEqual([child.get("typeface") for child in props][:2], [latin, ea])
        self.assertEqual(shape.find(".//a:rPr", NS).get("sz"), "2400")
        self.assertEqual(shape.find(".//a:t", NS).text, "Book 42")

    def test_same_word_different_roles_and_reordered_objects(self):
        root = slide("label-note", "label-logo", "label-title")
        note, logo, title = list(root.iter(f"{{{P}}}sp"))
        original = ET.tostring(logo)
        _apply_hybrid_fonts(svg(self.title, self.note), root, "01")
        self.check_faces(title, "Arial", "Malgun Gothic")
        self.check_faces(note, "Segoe Print", "Nanum Pen")
        self.assertEqual(ET.tostring(logo), original)

    def test_missing_or_duplicate_identity(self):
        cases = [
            (svg(self.title, self.title), slide("label-title"), "duplicate SVG"),
            (svg(self.title), slide("label-title", "label-title"), "duplicate native"),
            (svg(self.note), slide("renamed"), "missing native labels"),
            (svg(("label-title", "Arial")), slide("label-title"), "incomplete font pair"),
        ]
        for source, root, error in cases:
            with self.subTest(error=error), self.assertRaisesRegex(ValueError, error):
                _apply_hybrid_fonts(source, root, "02")

    def test_missing_editable_text(self):
        root = slide("label-note")
        body = root.find(".//p:txBody", NS)
        body.getparent().remove(body)
        with self.assertRaisesRegex(ValueError, "missing editable text"):
            _apply_hybrid_fonts(svg(self.note), root, "03")

    def test_legacy_sketch(self):
        root = slide("TextBox 1", "TextBox 2")
        _set_typefaces(root, "Segoe Print", "Nanum Pen")
        for shape in root.iter(f"{{{P}}}sp"):
            self.check_faces(shape, "Segoe Print", "Nanum Pen")


if __name__ == "__main__":
    unittest.main()
