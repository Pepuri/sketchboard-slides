"""Seal local review inputs and run the installed PPT Master after approval."""

import argparse
import hashlib
import json
import subprocess
import sys
from tempfile import TemporaryDirectory
from pathlib import Path


TOOLS = Path(__file__).resolve().parents[1] / ".tools"
PYTHON = TOOLS / "ppt-venv/Scripts/python.exe"
PPT_MASTER = TOOLS / "ppt-master/skills/ppt-master/scripts"
REVIEW_FILES = ("review.html", "font-mode.txt", "animations.json", "design_spec.md", "spec_lock.md")
REVIEW_DIRS = ("scenes", "animation", "svg_output", "notes", "media", "templates")


def review_files(project):
    paths = [project / name for name in REVIEW_FILES if (project / name).is_file()]
    for folder in REVIEW_DIRS:
        paths.extend(path for path in (project / folder).rglob("*") if path.is_file())
    if project / "review.html" not in paths or not any(
        path.parent == project / "svg_output" and path.suffix == ".svg" for path in paths
    ):
        raise ValueError("Both review.html and at least one SVG in svg_output/ are required")
    resolved = project.resolve()
    for path in paths:
        if not path.resolve().is_relative_to(resolved):
            raise ValueError(f"Review input resolves outside the revision: {path}")
    return sorted(paths)


def receipt(project):
    hashes = {
        path.relative_to(project).as_posix(): hashlib.sha256(path.read_bytes()).hexdigest()
        for path in review_files(project)
    }
    content = {"revision": project.name, "inputs": hashes}
    content["digest"] = hashlib.sha256(
        json.dumps(content, sort_keys=True).encode("utf-8")
    ).hexdigest()
    return content


def require_approval(project, actual):
    manifest = project / "review-manifest.json"
    approval = project / "approval.json"
    if not (manifest.is_file() and approval.is_file()):
        raise ValueError("Export requires a sealed review and the user's explicit approval")
    if json.loads(manifest.read_text(encoding="utf-8-sig")) != actual:
        raise ValueError("Reviewed inputs changed. Create and approve a new review revision")
    record = json.loads(approval.read_text(encoding="utf-8-sig"))
    if (record.get("revision"), record.get("digest")) != (actual["revision"], actual["digest"]):
        raise ValueError("Approval does not match this revision and digest")
    if not str(record.get("user_message", "")).strip():
        raise ValueError("Record the user's explicit approval of this revision")


def run_ppt_master(script, *args):
    subprocess.run([str(PYTHON), str(PPT_MASTER / script), *map(str, args)], check=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=("seal", "check", "export"))
    parser.add_argument("revision", type=Path)
    args = parser.parse_args()
    project = args.revision.resolve(strict=True)
    classroom = (project / "animation/lesson.json").is_file()
    if classroom:
        sys.path.insert(0, str(TOOLS.parent / ".agents/skills/sketchboard-slides/scripts"))
        from lesson_ink import validate_lesson, finish_lesson
        validate_lesson(project)
    actual = receipt(project)
    if args.action == "seal":
        manifest = project / "review-manifest.json"
        with manifest.open("x", encoding="utf-8") as stream:
            json.dump(actual, stream, indent=2, ensure_ascii=False)
            stream.write("\n")
        print(actual["digest"])
        return

    if args.action == "export":
        require_approval(project, actual)
    run_ppt_master(
        "svg_quality_checker.py", project, "--quick-generate", "--json",
    )
    if (project / "animations.json").is_file():
        run_ppt_master("animation_config.py", "validate", project)
    if args.action == "export":
        output = project / "release" / f"sketchboard-slides-{project.name}.pptx"
        if output.exists():
            raise ValueError(f"Release already exists: {output}")
        mode_file = project / "font-mode.txt"
        if sys.platform == "win32" and mode_file.is_file():
            helper = TOOLS.parent / ".agents/skills/sketchboard-slides/scripts/ensure-fonts.ps1"
            subprocess.run(["powershell.exe", "-NoProfile", "-ExecutionPolicy", "Bypass",
                            "-File", str(helper), "-Mode", mode_file.read_text().strip()], check=True)
        output.parent.mkdir(exist_ok=True)
        with TemporaryDirectory(dir=output.parent) as temp:
            staged = Path(temp) / output.name
            run_ppt_master(
                "svg_to_pptx.py", project, "--quick-generate", "--with-notes",
                "--conversion-trace", "--output", staged,
            )
            if classroom:
                finish_lesson(project, staged)
            elif (project / "animations.json").is_file():
                skill_scripts = TOOLS.parent / ".agents/skills/sketchboard-slides/scripts"
                sys.path.insert(0, str(skill_scripts))
                from finish_native_ink import finish_native_ink
                finish_native_ink(project, staged)
            staged.replace(output)
        print(f"Saved: {output}")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, subprocess.CalledProcessError) as error:
        sys.exit(str(error))
