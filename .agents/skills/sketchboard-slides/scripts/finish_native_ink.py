"""Finish PPT Master's direction-neutral wipes and embed the sealed audio in sketch releases."""
from pathlib import Path
from zipfile import ZipFile
from tempfile import TemporaryDirectory
import json
import wave
from lxml import etree as ET

P = "http://schemas.openxmlformats.org/presentationml/2006/main"
R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
A = "http://schemas.openxmlformats.org/drawingml/2006/main"
REL = "http://schemas.openxmlformats.org/package/2006/relationships"
CT = "http://schemas.openxmlformats.org/package/2006/content-types"
NS = {"p": P, "a": A}
ASSETS = Path(__file__).resolve().parents[1] / "assets/native-ink"


def xml(root):
    return ET.tostring(root, encoding="utf-8", xml_declaration=True, standalone=True)


def finish_native_ink(project, deck):
    config = json.loads((project / "animations.json").read_text(encoding="utf-8"))["slides"]
    pages = sorted((project / "svg_output").glob("*.svg"))
    if not any(any(k.startswith("ink-") for k in s.get("groups", {})) for s in config.values()):
        return
    changes = {}
    with TemporaryDirectory(dir=deck.parent) as tmp:
        result = Path(tmp) / deck.name
        with ZipFile(deck) as src:
            types = ET.fromstring(src.read("[Content_Types].xml"))
            for index, page in enumerate(pages, 1):
                cues = config.get(page.stem, {}).get("groups", {})
                if not cues or not all(k.startswith("ink-") for k in cues):
                    continue
                filename = f"ppt/slides/slide{index}.xml"
                root = ET.fromstring(src.read(filename))
                for props in root.xpath(".//a:rPr | .//a:defRPr | .//a:endParaRPr", namespaces=NS):
                    for tag, family in [("latin", "Segoe Print"), ("ea", "Nanum Pen")]:
                        face = props.find(f"a:{tag}", NS)
                        if face is None:
                            face = ET.Element(f"{{{A}}}{tag}")
                            following = {"ea", "cs", "sym", "hlinkClick", "hlinkMouseOver", "rtl", "extLst"} - {tag}
                            position = next((i for i, child in enumerate(props)
                                             if ET.QName(child).localname in following), len(props))
                            props.insert(position, face)
                        face.set("typeface", family)
                shapes = root.xpath(".//p:cNvPr", namespaces=NS)
                names = {el.get("id"): el.get("name") for el in shapes}
                effects = root.xpath('.//p:cTn[@presetClass="entr"]', namespaces=NS)
                if not effects:
                    raise ValueError(f"{page.stem}: missing native effects")
                # All cue delays use one clock started on slide entry.
                block = effects[0].getparent().getparent()
                seen = set()
                for effect in effects:
                    target = effect.find(".//p:spTgt", NS).get("spid")
                    name = names[target]
                    if name not in cues:
                        raise ValueError(f"{page.stem}: unexpected animated object {name}")
                    cue = cues[name]
                    seen.add(name)
                    edge = name.rsplit("-", 1)[-1]
                    animation = effect.find(".//p:animEffect", NS)
                    if edge != "fade":
                        effect.set("presetSubtype", str({"left":8, "right":2, "up":1, "down":4}[edge]))
                        animation.set("filter", f"wipe({edge})")
                    effect.set("nodeType","withEffect")
                    effect.find("p:stCondLst/p:cond", NS).set("delay", str(round(cue["delay"]*1000)))
                    animation.find(".//p:cTn", NS).set("dur", str(round(cue["duration"]*1000)))
                    block.append(effect.getparent())
                if seen != set(cues):
                    raise ValueError(f"{page.stem}: lost animated objects during SVG conversion")
                wavefile = project / "media" / f"{page.stem}-pen.wav"
                if wavefile.exists():
                    with wave.open(str(wavefile)) as audio:
                        duration = round(1000*audio.getnframes()/audio.getframerate())
                    template = ET.parse(str(ASSETS / "audio.xml")).getroot()
                    pic, play, track = list(template)
                    audio_id = str(1+max(map(int,names)))
                    pic.find(".//p:cNvPr", NS).set("id",audio_id)
                    relpath=f"ppt/slides/_rels/slide{index}.xml.rels"
                    rels=ET.fromstring(src.read(relpath))
                    def link(kind, target):
                        used={r.get("Id") for r in rels}
                        i=1
                        while f"rId{i}" in used: i+=1
                        rid=f"rId{i}"
                        ET.SubElement(rels,f"{{{REL}}}Relationship",Id=rid,Type=kind,Target=target)
                        return rid
                    basename=f"sketch-pen-{index}.wav"
                    target="../media/"+basename
                    pic.find(".//a:audioFile",NS).set(f"{{{R}}}link",link(R+"/audio",target))
                    pic.find(".//{http://schemas.microsoft.com/office/powerpoint/2010/main}media").set(f"{{{R}}}embed",link("http://schemas.microsoft.com/office/2007/relationships/media",target))
                    pic.find(".//a:blip",NS).set(f"{{{R}}}embed",link(R+"/image","../media/sketch-audio.png"))
                    changes["ppt/media/"+basename]=wavefile.read_bytes()
                    changes["ppt/media/sketch-audio.png"]=(ASSETS/"poster.png").read_bytes()
                    for ext, mime in [("wav","audio/wav"),("png","image/png")]:
                        if not any(n.get("Extension")==ext for n in types):
                            ET.SubElement(types,f"{{{CT}}}Default",Extension=ext,ContentType=mime)
                    root.find(".//p:spTree",NS).append(pic)
                    next_id=1+max(int(t.get("id")) for t in root.xpath(".//p:cTn",namespaces=NS))
                    for part in [play,track]:
                        for node in part.iter(f"{{{P}}}cTn"):
                            node.set("id",str(next_id));next_id+=1
                        for node in part.iter(f"{{{P}}}spTgt"):node.set("spid",audio_id)
                    play.find(".//p:cBhvr/p:cTn",NS).set("dur",str(duration))
                    wrapper=ET.Element(f"{{{P}}}par");wrapper.append(play);block.insert(0,wrapper)
                    root.xpath('.//p:cTn[@nodeType="tmRoot"]/p:childTnLst',namespaces=NS)[0].append(track)
                    changes[relpath]=xml(rels)
                changes[filename]=xml(root)
            changes["[Content_Types].xml"]=xml(types)
            with ZipFile(result,"w") as dest:
                for item in src.infolist():
                    dest.writestr(item,changes.pop(item.filename,src.read(item)))
                for name,data in changes.items():dest.writestr(name,data)
        result.replace(deck)
