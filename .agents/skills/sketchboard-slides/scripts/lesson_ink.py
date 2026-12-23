"""Compile a reviewed SVG and a short action list into shared classroom animation cues."""
from __future__ import annotations

import argparse
import base64
import io
import json
import math
import re
import wave
from array import array
from copy import deepcopy
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

from lxml import etree as ET

HERE = Path(__file__).resolve().parent
A = '{http://schemas.openxmlformats.org/drawingml/2006/main}'
P = '{http://schemas.openxmlformats.org/presentationml/2006/main}'
S = '{http://www.w3.org/2000/svg}'


def signed_audio(duration, intervals):
    """Use real pen samples only while a visible stroke or handwritten line grows."""
    source = array('h')
    source.frombytes((HERE.parent / 'assets/pen-paper/writing.s16le').read_bytes())
    rate = 22050
    samples = array('h', [0]) * round(duration * rate / 1000)
    intervals = sorted(intervals)
    merged = []
    for start, stop in intervals:
        if merged and start <= merged[-1][1] + 9:
            merged[-1][1] = max(stop, merged[-1][1])
        else:
            merged.append([start, stop])
    for k, (start, stop) in enumerate(merged):
        offset = (k * 12971 + start * 9 + 4013) % len(source)
        first, last = [round(t * rate / 1000) for t in (start, stop)]
        for i in range(first, last):
            envelope = max(0., min(1., (i - first) / 150, (last - i - 1) / 260))
            samples[i] = round(source[(offset + i - first) % len(source)] * .79 * envelope)
    buf = io.BytesIO()
    with wave.open(buf, 'wb') as f:
        f.setparams((1, 2, rate, len(samples), 'NONE', 'NONE'))
        f.writeframes(samples.tobytes())
    return 'data:audio/wav;base64,' + base64.b64encode(buf.getvalue()).decode('ascii')


def polyline(node):
    """The flat paginated builder exports absolute M/L centerlines."""
    d = node.get('d', '')
    if node.tag != S+'path' or node.get('fill') != 'none' or not d:
        return None
    if not re.fullmatch(r'\s*M[-+0-9.eE,\s]+(?:L[-+0-9.eE,\s]+)+', d):
        return None
    pairs = [float(n) for n in re.findall(r'[-+]?(?:\d*\.)?\d+(?:[eE][-+]?\d+)?', d)]
    points = list(zip(pairs[::2], pairs[1::2], strict=True))
    return [v for i, v in enumerate(points) if not i or math.dist(v, points[i-1]) > .0001]


def split_pen(points):
    """Turn a contour into short directional paths. Avoid a full-box wipe on a closed shape."""
    runs, current, length = [], [points[0]], 0.
    for next_pt in points[1:]:
        prev = current[-1]
        dx, dy = next_pt[0] - prev[0], next_pt[1] - prev[1]
        x, y = prev[0] - current[0][0], prev[1] - current[0][1]
        if length and (length > 90 or x*dx + y*dy < .56 * math.hypot(dx,dy) * math.hypot(x,y)):
            runs.append((current, length))
            current, length = [prev], 0.
        current.append(next_pt)
        length += math.hypot(dx,dy)
    if length:
        runs.append((current, length))
    for path, distance in runs:
        dx, dy = path[-1][0]-path[0][0], path[-1][1]-path[0][1]
        edge = ('left' if dx >= 0 else 'right') if abs(dx) >= abs(dy) else ('up' if dy >= 0 else 'down')
        yield path, distance, edge


def compile_page(source, plan, mode):
    """Number top-level SVG nodes from one, after the page background."""
    root = ET.fromstring(source, ET.XMLParser(resolve_entities=False))
    if root.get('viewBox', '').split() != ['0', '0', '1280', '720'] or root[0].get('id') != 'background':
        raise ValueError('Expected a paginated 1280 x 720 conversion SVG with a single background')
    nodes = list(root)
    parts = {}
    directed = set()
    events = []
    ids = [n.get('id') for n in nodes]
    for group in plan['beats']:
        cues, contact = [], []

        def cue(target, at, duration, effect, sound=False):
            at, duration = round(at), max(1, round(duration))
            if at < 0 or at+duration > group['duration']:
                raise ValueError(f"Cue outside beat: {target}, {at}, {duration}")
            cues.append(dict(id=target, at=at, dur=duration, fx=effect))
            if sound and mode != 'formal':
                contact.append((at, at+duration))

        for op, selection, start, span in group['actions']:
            if op not in {'draw','write','fade','left','up','down','right','appear'} or span <= 0:
                raise ValueError(f'Invalid effect or duration: {op}, {span}')
            indices = selection if isinstance(selection, list) else [selection]
            lines, paints = [], []
            for ref in indices:
                i = ids.index(ref) if isinstance(ref, str) else ref
                if not 0 < i < len(nodes) or i in directed:
                    raise ValueError(f'Invalid or repeated target {ref}')
                directed.add(i)
                el = nodes[i]
                name = f'shape-{i}'
                if op != 'draw':
                    cue(name, start, span, 'left' if op == 'write' else op,
                        op == 'write' or (op in {'left','right','up','down'} and next(el.iter(S+'text'), None) is None))
                    continue
                pts = polyline(el)
                if pts and len(pts) > 1:
                    paths = list(split_pen(pts))
                    if len(paths) > 1:
                        parts[i] = [p for p, _, _ in paths]
                    for j, (_, length, edge) in enumerate(paths):
                        partname = f'{name}-{j}' if i in parts else name
                        lines.append((partname, max(7, length ** .82), edge))
                elif el.tag == S+'polygon' or (el.tag == S+'path' and el.get('fill') != 'none'):
                    paints.append(name)
                else:
                    raise ValueError(f'Draw expects polygon fills or absolute M/L centerlines: {i}')
            if op == 'draw':
                if not lines:
                    raise ValueError('A drawing must have at least one stroke')
                # Each small pencil movement gets a separate start, including inside a loop.
                # The colors arrive after the outline, in the original stacking order.
                tail = min(200, round(span*.16)) if paints else 0
                run = span-tail
                weight = sum(w for _, w, _ in lines)
                total = 0.
                for key, w, edge in lines:
                    begin = round(run * total/weight)
                    total += w
                    end = round(run * total/weight)
                    if end <= begin:
                        raise ValueError('Increase the drawing duration for these paths')
                    cue(key, start+begin, end-begin, edge, True)
                for key in paints:
                    cue(key, start+run, tail, 'fade')
        cues.sort(key=lambda c:c['at'])
        if not cues or cues[0]['at'] != 0:
            raise ValueError('The first visible effect must start on the click')
        audio = signed_audio(group['duration'],contact) if contact and plan.get('sound',True) else None
        events.append(dict(duration=group['duration'], audio=audio, cues=cues))
    for i, node in enumerate(nodes[1:],1):
        if i in parts:
            for k, pts in enumerate(parts[i]):
                piece = deepcopy(node)
                piece.set('d', 'M'+' L'.join(f'{x:.4f} {y:.4f}' for x,y in pts))
                piece.set('id', f'shape-{i}-{k}')
                node.addprevious(piece)
            root.remove(node)
        else:
            node.set('id', f'shape-{i}')
    return dict(title=plan['title'], svg=ET.tostring(root,encoding='unicode'), beats=events), parts


def write_player(path, title, versions, lang='ko'):
    from json import dumps
    template = (HERE/'lesson-player.html').read_text(encoding='utf-8')
    if template.count('__LESSON_DATA__') != 1:
        raise ValueError('Invalid classroom player')
    font = (HERE.parent/'assets/nanum-pen/NanumPenScript-Regular.ttf').read_bytes()
    embedded = '@font-face{font-family:"Nanum Pen Script";src:url(data:font/ttf;base64,' + base64.b64encode(font).decode() + ') format("truetype")}'
    template = template.replace('<style>', '<style>'+embedded, 1)
    raw = dumps(dict(title=title,lang=lang,versions=versions),ensure_ascii=False,separators=(',',':'))
    with Path(path).open('x',encoding='utf-8',newline='\n') as stream:
        stream.write(template.replace('__LESSON_DATA__',raw.replace('<','\\u003c')))


def _segment(proto, spid, label, points):
    shape = deepcopy(proto)
    prop = shape.find(P+'nvSpPr/'+P+'cNvPr')
    prop.attrib.update({'id':str(spid), 'name':label})
    transform = shape.find(P+'spPr/'+A+'xfrm')
    if any(k in transform.attrib for k in ('rot','flipH','flipV')):
        raise ValueError('Convert rotated paths to page coordinates first')
    lst = shape.find(P+'spPr/'+A+'custGeom/'+A+'pathLst')
    if lst is None:
        raise ValueError('The stroke must be a native freeform')
    world = [(round(x*9525),round(y*9525)) for x,y in points]
    left,top = map(min,zip(*world))
    right,bottom = map(max,zip(*world))
    w = str(max(1,right-left))
    h = str(max(1,bottom-top))
    transform.find(A+'off').attrib.update({'x':str(left),'y':str(top)})
    transform.find(A+'ext').attrib.update({'cx':w,'cy':h})
    lst.clear()
    path = ET.SubElement(lst,A+'path',w=w,h=h,fill='none')
    for i,(x,y) in enumerate(world):
        command = ET.SubElement(path,A+('lnTo' if i else 'moveTo'))
        ET.SubElement(command,A+'pt',x=str(x-left),y=str(y-top))
    return shape


def _fit_writing(node, shape):
    """Fit a single editable line to its visible advance before applying a Wipe.

    Conversion boxes often assume full-width CJK. A blank right margin can make
    the visible ink finish halfway through the matching audio.
    """
    from functools import lru_cache
    from PIL import ImageFont
    import os
    labels = list(node.iter(S+'text'))
    if len(labels)!=1 or len(labels[0]) or not labels[0].text:
        return
    label = labels[0]
    if 'Nanum Pen' not in label.get('font-family',''):
        return
    body = shape.find('.//'+P+'txBody')
    if body is None or label.get('text-anchor','start')!='start':
        return
    face = body.find(A+'bodyPr')
    if face is None or face.get('wrap')!='none':
        return
    px = float(label.get('font-size','0'))
    if px <= 0:
        return
    win = Path(os.environ.get('WINDIR','C:/Windows'))/'Fonts'
    bundled = HERE.parent/'assets/nanum-pen/NanumPenScript-Regular.ttf'
    families = {'Segoe Print':win/'segoepr.ttf', 'Nanum Pen Script':bundled,
                'Nanum Pen':bundled, 'Malgun Gothic':win/'malgun.ttf', 'Arial':win/'arial.ttf'}
    fonts = [families.get(n.strip().strip("'\"")) for n in label.get('font-family').split(',')]
    @lru_cache(maxsize=2)
    def font(index):
        path = fonts[index] if index<len(fonts) else None
        if not path or not path.exists():
            raise ValueError('Install the reviewed fonts to match the text animation in PowerPoint')
        return ImageFont.truetype(str(path),round(px*16))
    advance = sum(font(1 if ord(c)>255 else 0).getlength(c) for c in label.text)/16
    width = str(round((advance+3)*9525))
    for transform in shape.iter(A+'xfrm'):
        for tag in ('ext','chExt'):
            size = transform.find(A+tag)
            if size is not None:
                size.set('cx',width)
    fit = face.find(A+'spAutoFit')
    if fit is not None:
        fit.tag = A+'noAutofit'


def bind_slide(files, index, slide, source, page, parts, *, automatic=False):
    """Bind before presentation-level grouping, while native and SVG order still agree."""
    from lesson_timing import apply_timing
    svg = ET.fromstring(source, ET.XMLParser(resolve_entities=False))
    tree = slide.find(P+'cSld/'+P+'spTree')
    elements = [s for s in list(tree)[2:] if s.tag!=P+'extLst'
                and not (s.tag==P+'pic' and s[0][0].get('name','').startswith('Pen audio'))]
    if len(elements) != len(svg)-1:
        raise ValueError(f'Check the flat SVG conversion, slide {index}, {len(elements)} native objects for {len(svg)-1} SVG objects')
    def compact(a):
        return ''.join(a.split())
    writing = {c['id'] for b in page['beats'] for c in b['cues'] if c['fx']=='left'}
    mapping = {}
    largest = max(int(e.get('id')) for e in tree.iter(P+'cNvPr'))
    for i, (node, shape) in enumerate(zip(list(svg)[1:],elements,strict=True),1):
        prop = shape[0][0]
        if node.tag == S+'g' and node.get('id') and node.get('id') != prop.get('name'):
            raise ValueError(f'Group name mismatch at {index}/{i}: {prop.get("name")}')
        original = ''.join(''.join(t.itertext()) for t in node.iter(S+'text'))
        converted = ''.join(t.text or '' for t in shape.iter(A+'t'))
        if compact(original) != compact(converted):
            raise ValueError(f'Native text mismatch at {index}/{i}: {original!r} vs {converted!r}')
        if f'shape-{i}' in writing and original:
            _fit_writing(node, shape)
        if i in parts:
            for j, points in enumerate(parts[i]):
                largest += 1
                mapping[f'shape-{i}-{j}'] = f'shape-{largest}'
                shape.addprevious(_segment(shape, largest, f'Ink {i}.{j+1}', points))
            tree.remove(shape)
        else:
            mapping[f'shape-{i}'] = 'shape-'+prop.get('id')
    beats = deepcopy(page['beats'])
    for beat in beats:
        for c in beat['cues']:
            c['id'] = mapping[c['id']]
    apply_timing(files, index, slide, beats, automatic=automatic)


def compile_revision(revision):
    revision = Path(revision)
    config = json.loads((revision/'animation/lesson.json').read_text(encoding='utf-8-sig'))
    mode = (revision/'font-mode.txt').read_text(encoding='utf-8-sig').strip().lower()
    if mode not in ('formal','hybrid','sketch'):
        raise ValueError('Expected formal, hybrid or sketch in font-mode.txt')
    svgs = sorted((revision/'svg_output').glob('*.svg'))
    if len(svgs)!=len(config['pages']) or not svgs:
        raise ValueError('Expected one lesson plan per conversion SVG')
    prepared = []
    for path, plan in zip(svgs,config['pages'],strict=True):
        source = path.read_bytes()
        prepared.append((source, *compile_page(source,plan,mode)))
    return config, dict(mode=mode,pages=[p[1] for p in prepared]), prepared


def prune_pen_audio(files):
    media = {Path(r.get('Target','')).name for key,data in files.items()
             if key.endswith('.rels') for r in ET.fromstring(data)}
    for key in list(files):
        if key.startswith(('ppt/media/pen-', 'ppt/media/sketch-pen-', 'ppt/media/lesson-pen-')) and Path(key).name not in media:
            del files[key]


def validate_lesson(revision):
    """Detect stale previews, changed assets or a divergent action list."""
    from tempfile import TemporaryDirectory
    config, version, prepared = compile_revision(revision)
    with TemporaryDirectory() as t:
        check = Path(t)/'review.html'
        write_player(check, config['title'], [version], config.get('lang','ko'))
        preview = (Path(revision)/'review.html').read_text(encoding='utf-8-sig')
        if check.read_text(encoding='utf-8') != preview:
            raise ValueError('Preview no longer matches the lesson. Rebuild and review the changed revision.')
    return version['mode'], prepared


def finish_lesson(revision, staged):
    """Apply the preview's exact plan to a new staged native conversion."""
    from finish_native_ink import _apply_hybrid_fonts, _set_typefaces
    mode, prepared = validate_lesson(revision)
    with ZipFile(staged) as z:
        files = {key:z.read(key) for key in z.namelist()}
    presentation = ET.fromstring(files['ppt/presentation.xml'])
    if len(presentation.find(P+'sldIdLst')) != len(prepared):
        raise ValueError('Conversion page count mismatch')
    for index, args in enumerate(prepared,1):
        slide = ET.fromstring(files[f'ppt/slides/slide{index}.xml'])
        if mode == 'hybrid':
            _apply_hybrid_fonts(ET.fromstring(args[0]), slide, f'page {index}')
        elif mode == 'sketch':
            _set_typefaces(slide, 'Segoe Print', 'Nanum Pen')
        bind_slide(files, index, slide, *args)
    prune_pen_audio(files)
    with ZipFile(staged,'w',compression=ZIP_DEFLATED) as z:
        for key, value in files.items():
            z.writestr(key, value)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Preview a click-driven lesson in a new revision.')
    parser.add_argument('revision',type=Path)
    args = parser.parse_args()
    config, version, _ = compile_revision(args.revision)
    output = args.revision/'review.html'
    write_player(output, config['title'], [version], config.get('lang','ko'))
    print(output)
