"""Exercise click boundaries, directional drawing and sound without opening Office."""
import base64
import io
import sys
import unittest
import wave
from pathlib import Path
from lxml import etree as ET

sys.path.insert(0, str(Path(__file__).resolve().parents[1]/'.agents/skills/sketchboard-slides/scripts'))
from lesson_ink import compile_page, P
from lesson_timing import apply_timing

SVG = b"""<svg viewBox="0 0 1280 720" xmlns="http://www.w3.org/2000/svg">
<rect id="background" width="1280" height="720" fill="#fff"/>
<polygon points="1,1 60,1 60,60 1,60" fill="#ffe680"/>
<path d="M1 1 L60 1 L60 60 L1 60 L1 1" fill="none"/>
<text id="answer">Done</text></svg>"""
PLAN = {'title':'Box', 'beats':[
    {'duration':1300, 'actions':[['draw',[1,2],0,980]]},
    {'duration':800, 'actions':[['write','answer',0,480]]},
]}


class LessonTest(unittest.TestCase):
    def test_growth(self):
        page, parts = compile_page(SVG, PLAN, 'hybrid')
        self.assertEqual(len(parts[2]),4)
        a,b = page['beats']
        self.assertEqual([c['fx'] for c in a['cues']],['left','up','right','down','fade'])
        self.assertEqual(b['cues'][0]['at'],0)
        for beat in (a,b):
            with wave.open(io.BytesIO(base64.b64decode(beat['audio'].split(',')[1]))) as audio:
                rate = audio.getframerate()
                self.assertEqual(audio.getnframes(),round(rate*beat['duration']/1000))
                data = audio.readframes(audio.getnframes())
                self.assertTrue(any(data[:rate//2]))
                self.assertFalse(any(data[-rate//2:]))
        formal,_ = compile_page(SVG, PLAN, 'formal')
        self.assertFalse(any(b['audio'] for b in formal['beats']))

    def test_invalid(self):
        for actions in [[['write',3,1,200]], [['write',3,0,750]], [['write',3,0,20],['fade',3,20,40]]]:
            with self.assertRaises(ValueError):
                compile_page(SVG, {'title':'Box','beats':[{'actions':actions,'duration':450}]}, 'hybrid')

    def test_native_clicks(self):
        page,_ = compile_page(SVG, PLAN, 'hybrid')
        xml = '<p:sld xmlns:p="'+P[1:-1]+'"><p:cSld><p:spTree/></p:cSld></p:sld>'
        slide = ET.fromstring(xml)
        for i,cue in enumerate([c for beat in page['beats'] for c in beat['cues']],2):
            ET.SubElement(slide[0][0], P+'cNvPr', id=str(i), name='Test')
            cue['id'] = 'shape-'+str(i)
        parts = {'ppt/slides/_rels/slide1.xml.rels':b'<Relationships/>','[Content_Types].xml':b'<Types/>'}
        apply_timing(parts,1,slide,page['beats'])
        self.assertEqual(len(slide.xpath('.//*[@nodeType="clickEffect"]')),2)
        self.assertEqual([el.get('cmd') for el in slide.iter(P+'cmd')],['play','play'])
        self.assertIsNone(slide.find(P+'transition').get('advTm'))
        for i,beat in enumerate(page['beats'],1):
            self.assertEqual(parts[f'ppt/media/lesson-pen-1-{i}.wav'],base64.b64decode(beat['audio'].split(',')[1]))


if __name__ == '__main__':
    unittest.main()
