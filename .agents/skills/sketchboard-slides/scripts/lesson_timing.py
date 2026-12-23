"""Compile lesson cues into native PowerPoint click groups or a continuous preview."""
import base64
import io
import re
import wave
from itertools import count
from pathlib import Path

from lxml import etree as ET

P = "{http://schemas.openxmlformats.org/presentationml/2006/main}"
A = "{http://schemas.openxmlformats.org/drawingml/2006/main}"
R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
REL = "{http://schemas.openxmlformats.org/package/2006/relationships}"
CT = "{http://schemas.openxmlformats.org/package/2006/content-types}"
M = "{http://schemas.microsoft.com/office/powerpoint/2010/main}"
ASSETS = Path(__file__).resolve().parents[1] / "assets/native-ink"
EDGES = {"left": 8, "right": 2, "up": 1, "down": 4}


def _xml(element):
    return ET.tostring(element, encoding="UTF-8", xml_declaration=True, standalone=True)


def _add(parent, tag, **attributes):
    return ET.SubElement(parent, P + tag, {k: str(v) for k, v in attributes.items()})


def _start(node, delay):
    return _add(_add(node, "stCondLst"), "cond", delay=delay)


def _parallel(parent, ids, delay, auto=False):
    node = _add(_add(parent, "par"), "cTn", id=next(ids), fill="hold")
    condition = _start(node, delay)
    if auto:
        _add(_add(condition.getparent(), "cond", evt="onBegin", delay=0), "tn", val=2)
    return _add(node, "childTnLst")


def _entrance(block, ids, spid, fx, delay, duration, click):
    preset = {"fade": 10, "appear": 1}.get(fx, 22)
    node = _add(_add(block, "par"), "cTn", id=next(ids), fill="hold",
                presetClass="entr", presetID=preset, presetSubtype=EDGES.get(fx, 0),
                nodeType="clickEffect" if click else "withEffect")
    _start(node, delay)
    commands = _add(node, "childTnLst")
    show = _add(commands, "set")
    behavior = _add(show, "cBhvr")
    _start(_add(behavior, "cTn", id=next(ids), dur=1, fill="hold"), 0)
    _add(_add(behavior, "tgtEl"), "spTgt", spid=spid)
    _add(_add(behavior, "attrNameLst"), "attrName").text = "style.visibility"
    _add(_add(show, "to"), "strVal", val="visible")
    if fx != "appear":
        effect = _add(commands, "animEffect", transition="in",
                      filter="fade" if fx == "fade" else f"wipe({fx})")
        behavior = _add(effect, "cBhvr")
        _add(behavior, "cTn", id=next(ids), dur=duration)
        _add(_add(behavior, "tgtEl"), "spTgt", spid=spid)


def _links(element):
    return {v for item in element.iter() for k, v in item.attrib.items()
            if v and k.startswith("{" + R + "}")}


def _remove_old_tracks(slide, rels):
    # Keep unrelated pictures and media, including a poster shared with another object.
    obsolete = set()
    for child in list(slide):
        if child.tag in (P + "timing", P + "transition"):
            obsolete.update(_links(child))
            slide.remove(child)
    for pic in list(slide.iter(P + "pic")):
        props = pic.find(P + "nvPicPr/" + P + "cNvPr")
        if (props is not None and props.get("name", "").startswith("Pen audio")
                and pic.find(".//" + A + "audioFile") is not None):
            obsolete.update(_links(pic))
            pic.getparent().remove(pic)
    live = _links(slide)
    for relation in list(rels):
        rid = relation.get("Id")
        if rid not in live and (rid in obsolete or relation.get("Type", "").endswith(("/audio", "/media"))):
            rels.remove(relation)


def _attach_audio(files, rels, tree, tracks, block, ids, spid, index, number, uri, delay):
    prefix = "data:audio/wav;base64,"
    if not uri.startswith(prefix):
        raise ValueError("Expected embedded PCM WAV for the beat")
    data = base64.b64decode(uri[len(prefix):], validate=True)
    with wave.open(io.BytesIO(data)) as wav:
        length = max(1, round(wav.getnframes() * 1000 / wav.getframerate()))

    def link(kind, filename):
        known = {item.get("Id") for item in rels}
        rid = next(f"rId{i}" for i in count(1) if f"rId{i}" not in known)
        ET.SubElement(rels, REL + "Relationship", Id=rid, Type=kind, Target="../media/" + filename)
        return rid

    basename = f"lesson-pen-{index}-{number}.wav"
    poster = "sketch-audio.png"
    files["ppt/media/" + basename] = data
    files["ppt/media/" + poster] = (ASSETS / "poster.png").read_bytes()
    pic, play, track = list(ET.parse(str(ASSETS / "audio.xml")).getroot())
    props = pic.find(".//" + P + "cNvPr")
    props.set("id", str(spid))
    props.set("name", f"Pen audio {number}")
    pic.find(".//" + A + "audioFile").set("{" + R + "}link", link(R + "/audio", basename))
    pic.find(".//" + M + "media").set("{" + R + "}embed", link(
        "http://schemas.microsoft.com/office/2007/relationships/media", basename))
    pic.find(".//" + A + "blip").set("{" + R + "}embed", link(R + "/image", poster))
    for part in (play, track):
        for node in part.iter(P + "cTn"):
            node.set("id", str(next(ids)))
        for target in part.iter(P + "spTgt"):
            target.set("spid", str(spid))
    # Each beat owns a fresh WAV. A plain play command also keeps the PowerPoint
    # click index readable in decks with several dense animation sequences.
    play.find(".//" + P + "cmd").set("cmd", "play")
    play.find(P + "stCondLst/" + P + "cond").set("delay", str(delay))
    play.find(".//" + P + "cBhvr/" + P + "cTn").set("dur", str(length))
    tree.insert(next((i for i, c in enumerate(tree) if c.tag == P + "extLst"), len(tree)), pic)
    _add(block, "par").append(play)
    tracks.append(track)


def apply_timing(files: dict[str, bytes], index: int, slide: ET._Element, beats: list, *, automatic=False) -> None:
    """Replace a page's effects. All cue offsets are relative to their own beat.

    Use one manual advance per beat, or a single slide-entry clock for video.
    Update the supplied slide and package dictionary. Keep the editable artwork.
    """
    if index < 1 or not beats:
        raise ValueError("A one-based slide index and at least one beat are required")
    relpath = f"ppt/slides/_rels/slide{index}.xml.rels"
    rels = ET.fromstring(files[relpath])
    tree = slide.find(P + "cSld/" + P + "spTree")
    _remove_old_tracks(slide, rels)
    shapes = {e.get("id") for e in tree.iter(P + "cNvPr")}
    audio_ids = count(max(map(int, shapes)) + 1)
    ids = count(1)
    transition = ET.Element(P + "transition", advClick="1")
    timing = ET.Element(P + "timing")
    root = _add(_add(_add(timing, "tnLst"), "par"), "cTn", id=next(ids),
                dur="indefinite", restart="never", nodeType="tmRoot")
    tracks = _add(root, "childTnLst")
    seq = _add(tracks, "seq", concurrent=1, nextAc="seek")
    main = _add(seq, "cTn", id=next(ids), dur="indefinite", nodeType="mainSeq")
    groups = _add(main, "childTnLst")
    for tag, event in (("prevCondLst", "onPrev"), ("nextCondLst", "onNext")):
        cond = _add(_add(seq, tag), "cond", evt=event, delay=0)
        _add(_add(cond, "tgtEl"), "sldTgt")

    elapsed = 0
    for number, beat in enumerate(beats, 1):
        duration = round(beat["duration"])
        if duration <= 0 or not beat["cues"]:
            raise ValueError(f"Beat {number} has no duration or no visual cues")
        if not automatic or number == 1:
            block = _parallel(_parallel(groups, ids, "indefinite", automatic), ids, 0)
        offset = elapsed if automatic else 0
        for j, cue in enumerate(sorted(beat["cues"], key=lambda c: c["at"])):
            match = re.fullmatch(r"shape-([0-9]+)", cue["id"])
            if not match or match[1] not in shapes:
                raise ValueError(f"Slide {index} has no target {cue['id']}")
            fx = cue["fx"]
            at = round(cue["at"])
            if (fx not in EDGES and fx not in ("appear", "fade")) or at < 0:
                raise ValueError(f"Invalid lesson effect or offset for {cue['id']}")
            _entrance(block, ids, match[1], fx, offset + at, max(1, round(cue["dur"])),
                      click=not automatic and j == 0)
        if beat.get("audio"):
            _attach_audio(files, rels, tree, tracks, block, ids, next(audio_ids),
                          index, number, beat["audio"], offset)
        elapsed += duration
    if automatic:
        transition.set("advTm", str(elapsed))
    if any(beat.get("audio") for beat in beats):
        types = ET.fromstring(files["[Content_Types].xml"])
        for ext, mime in (("wav", "audio/wav"), ("png", "image/png")):
            if not any(t.get("Extension", "").lower() == ext for t in types):
                types.insert(0, ET.Element(CT + "Default", Extension=ext, ContentType=mime))
        files["[Content_Types].xml"] = _xml(types)
    position = next((i for i, c in enumerate(slide) if c.tag == P + "extLst"), len(slide))
    slide.insert(position, transition)
    slide.insert(position + 1, timing)
    files[relpath] = _xml(rels)
    files[f"ppt/slides/slide{index}.xml"] = _xml(slide)
