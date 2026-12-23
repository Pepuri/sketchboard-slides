# Sketchboard Slides

Choose **Formal** for conventional presentations, **Hybrid** for technical training with handwritten explanations, or **Sketch** for a full whiteboard. See the [visual mode guide](.agents/skills/sketchboard-slides/references/visual-modes.md). The included Korean handwriting font is [Nanum Pen Script](assets/nanum-pen/OFL.txt), licensed under the SIL Open Font License.

A Windows-first Codex skill for turning technical concepts into hand-drawn explainers, reviewing the animation in a browser, and producing an editable PowerPoint after the user approves the reviewed revision.

## Get started on Windows

Clone the repository and open its folder as a project in Codex.

```powershell
git clone https://github.com/Pepuri/sketchboard-slides.git
cd sketchboard-slides
```

Follow [Windows setup](#windows-setup) once to build the local tools and connect Excalimate. Start a fresh Codex chat in this project and invoke `$sketchboard-slides`.

Hybrid and Sketch reviews use recorded pen-on-paper sound, synchronized to drawing strokes, with a mute control and silent reading holds. The skill includes the [recording credit and CC0 terms](.agents/skills/sketchboard-slides/assets/pen-paper/SOURCE.txt) and the [local audio renderer](.agents/skills/sketchboard-slides/scripts/pen-track.mjs). Handwritten text uses real Nanum Pen Script glyphs for Korean and Segoe Print for Latin and numerals. Animate a separate underline or bracket to preserve each letterform.

## Start a project

Open this checkout in Codex and invoke `$sketchboard-slides`. Give it the subject, audience, desired length, and any slide template or visual reference. For an illustrated lesson, ask it to finish one representative scene first so you can review the drawing, lettering, pacing, and camera movement.

> Use $sketchboard-slides to teach new data engineers the difference between change data capture and full loads. Build the first illustrated scene for browser review. Use my PowerPoint template for the final deck.

The skill researches the topic, drafts editable Excalidraw scenes, animates them with Excalimate, and submits a browser preview. Revisions can return to any earlier stage. Explicit approval of that revision unlocks PowerPoint export and desktop playback checks.

## Three modes in one lesson

| Mode | Title, body and figures | Instructor notes and diagram labels |
| --- | --- | --- |
| Formal | Malgun Gothic and Arial | Printed, with restrained reveals and silent playback |
| Hybrid | Malgun Gothic and Arial | Nanum Pen Script and Segoe Print for questions, actions and annotations |
| Sketch | Nanum Pen Script and Segoe Print | Handwritten labels and animated ink throughout |

In Hybrid, a question at the top of the page stays printed. A question next to a drawing can look like the instructor just wrote it. Keep exact values, UI labels and procedure steps easy to read. Choose a whole-page exception for a formal table or a full sketch.

[See the role mapping](.agents/skills/sketchboard-slides/references/workflow.md#mix-print-and-handwriting) and the [three-page comparison source](examples/lettering-modes/storyboard.mjs). After setup, run `node examples/fabric/build-review.mjs v1 lettering-modes` to see one scene in all three modes. Use a new revision number for later builds.

## Instructor-led playback

For a classroom deck the skill uses one click per teaching step. Outlines grow along the pen path, colors follow and editable handwritten labels reveal from the left. The instructor can pause between steps. The offline HTML player and native PowerPoint use the same visual cues and embedded pen audio. Formal pages stay silent.

Try the [library lesson](examples/click-lesson/storyboard.mjs) with `node examples/fabric/build-review.mjs v1 click-lesson` after setup. See [instructor-led ink](.agents/skills/sketchboard-slides/references/instructor-led.md) for the action format and playback checks.

## Visual storytelling and motion

The [direction guide](.agents/skills/sketchboard-slides/references/visual-storytelling.md) shows how to study an entire reference video, inspect a specific transition and turn the findings into an original shot sheet. Carry a recognizable object from the opening question through a visible exception and its resolution.

In [The journey of book 42](examples/return-desk/revisions/v5/review.html), a return scan leaves a puzzle. The screen says the book was returned, yet its shelf is empty. Follow the yellow book from cart to shelf and watch the second scan confirm its location. Open the downloaded HTML in Edge or Chrome and select **Play from start**. The [storyboard](examples/return-desk/storyboard.mjs) keeps all parts of the book together during travel. Its camera closes in on the empty slot and returns to the wide view.

![The yellow book travels from a cart to the gap between books 41 and 43](examples/return-desk/revisions/v5/in-transit.png)

After [Windows setup](#windows-setup), rebuild the two scenes in a new revision. The last two commands use a local Playwright installation and a Chromium browser. See [review options](.agents/skills/sketchboard-slides/references/review.md) for paths and the limits of automated checks.

```powershell
node scripts/test-camera-track.mjs
node examples/fabric/build-review.mjs v6 return-desk
$rev = 'examples/return-desk/revisions/v6'
node .agents/skills/sketchboard-slides/scripts/review-frames.mjs $rev --motion --mobile
node .agents/skills/sketchboard-slides/scripts/check-lettering.mjs $rev
```

The [camera and object guide](.agents/skills/sketchboard-slides/references/workflow.md#direct-the-camera) explains how to use `shots` and `moves` in new scenes. The web player and Excalimate support both tracks. The flat PowerPoint inputs keep the final layout. Recreate motion separately for an approved PowerPoint release.

## Sketch reference

Open the archived [three-slide duplicate order lesson (v6)](examples/duplicate-orders/revisions/v6/review.html) locally to see an earlier sketch treatment. For current playback and pen audio, use the book example above. Rebuild a new revision with `node examples/fabric/build-review.mjs v7 duplicate-orders`.

Sketch PowerPoint releases use editable stroke segments, directional Wipes and a separate pen audio track. Text and shape edits appear in the slide show. See the [native PowerPoint ink guide](.agents/skills/sketchboard-slides/references/native-ink.md).

## Examples

| Example | Preview and sources | Verified |
| --- | --- | --- |
| The journey of book 42 | [23-second review](examples/return-desk/revisions/v5/review.html) · [Source](examples/return-desk/storyboard.mjs) | Two scenes with English lettering, an animated book, camera moves and recorded pen audio. Tested in Edge. |
| Duplicate orders after a retry | [60-second whiteboard review](examples/whiteboard/revisions/v6/review.html) · [Still preview](examples/whiteboard/revisions/v6/preview.jpg) · [Editable animation](examples/whiteboard/revisions/v6/whiteboard.excanim) | Korean handwriting draws stroke by stroke. A request, receipts, and camera move across one board. [Full Edge playback](examples/whiteboard/revisions/v6/full-playback.json) |
| Microsoft Fabric storage | [Five-slide review](examples/fabric/revisions/v5/review.html) · [Editable source scenes](examples/fabric/revisions/v5/scenes) | Rendered review, camera moves, SVG preflight, and animation configuration. [Browser checks](examples/fabric/revisions/v5/validation/edge-review.json) |

The earlier examples use Korean lettering and captions. Clone this repository or download a review HTML file, then open it locally in Edge or Chrome. GitHub displays HTML as source. The browser examples play locally without a server or subscription.

## Windows setup

Install Git, Node.js, and Python, and open PowerShell at the repository root. The reference environment used Node.js 24.19.0, npm 11.17.0, and Python 3.12.14.

Get the pinned upstream checkouts. Review their licenses and the build entry points before installing dependencies.

```powershell
git clone --no-checkout https://github.com/excalimate/excalimate.git .tools/excalimate
git -C .tools/excalimate checkout --detach 8911c8708018d46c5e3463b8bd009ddfb0d7dd5e
git clone --no-checkout https://github.com/hugohe3/ppt-master.git .tools/ppt-master
git -C .tools/ppt-master checkout --detach 58cf5cc4b6e3b5a422a8dd51b233986461a4fd72
```

Build the editor and server, and install the PowerPoint dependencies into a project-local virtual environment. Replace `<python.exe>` with the path to an installed Python executable.

```powershell
Push-Location .tools\excalimate
npm.cmd ci --ignore-scripts --no-fund --no-audit --cache ..\npm-cache
npm.cmd run build
npm.cmd run build --workspace @excalimate/mcp-server
Pop-Location

& '<python.exe>' -m venv .tools\ppt-venv
& .tools\ppt-venv\Scripts\python.exe -m pip install -r requirements-ppt-master.txt
```

Register the built MCP server and start a fresh Codex chat. The server uses stdio, and its checkpoints stay under this checkout.

```powershell
$node = (Get-Command node).Source
$mcp = (Resolve-Path '.tools/excalimate/mcp-server/dist/index.js').Path
$tmp = (New-Item -ItemType Directory -Force .tools\project-tmp).FullName
codex mcp add excalimate-local --env "TEMP=$tmp" --env "TMP=$tmp" -- $node $mcp --stdio
codex mcp get excalimate-local
```

To edit either source format in the browser, serve the built editor over loopback and open `http://127.0.0.1:49317`. Stop the server from its console when finished.

```powershell
& .tools\ppt-venv\Scripts\python.exe -m http.server 49317 --bind 127.0.0.1 --directory .tools\excalimate\dist
```

## Project layout

| Path | Purpose |
| --- | --- |
| [`.agents/skills/sketchboard-slides/`](.agents/skills/sketchboard-slides/SKILL.md) | Skill entry point, [whiteboard direction](.agents/skills/sketchboard-slides/references/whiteboard.md), and [release workflow](.agents/skills/sketchboard-slides/references/workflow.md) |
| `examples/whiteboard/` | Illustration and lettering sources, lesson timing, browser player, and a 60-second revision |
| `examples/fabric/` | Storyboard, five-slide generator, and a revision with editable scenes, animations, SVG conversion inputs, and slide notes |
| [`scripts/release.py`](scripts/release.py) | Seals review inputs with SHA-256, checks the conversion inputs, and verifies approval before launching the local PPT Master exporter |
| `.tools/` | Local upstream checkouts, build outputs, Python environment, and MCP checkpoints |

To build a new review, choose an unused revision number.

```powershell
node examples/whiteboard/build.mjs v7 --lesson
node examples/fabric/build-review.mjs v6
& .tools\ppt-venv\Scripts\python.exe scripts/release.py check examples/fabric/revisions/v6
& .tools\ppt-venv\Scripts\python.exe scripts/release.py seal examples/fabric/revisions/v6
```

## PowerPoint and validation

Approve the exact browser revision in chat. Codex records that approval against the sealed input digest before creating a final PPTX. Keep text and diagrams editable through PowerPoint shapes where possible. Use native reveals for simple motion and Morph where adjacent endpoints are prepared. Exact pen timing and continuous camera moves may require embedded media. Keep the editable scene and animation sources available alongside the project.

The Fabric example passed the SVG preflight with zero blocking errors and passed the native motion configuration check. The export gate refused to create a PPTX without user approval. The example package contains preview and source files. Desktop PowerPoint verification belongs to each approved release. The whiteboard builder produces animation and review inputs; the Fabric builder also prepares a native SVG-to-PowerPoint project.

## Upstream projects and license

- [Excalidraw](https://github.com/excalidraw/excalidraw) provides the editable hand-drawn scene format and the editor embedded in Excalimate.
- [Excalimate](https://github.com/excalimate/excalimate) provides the editor, local MCP server, project schema, and animation engine.
- [PPT Master](https://github.com/hugohe3/ppt-master) provides native SVG-to-PowerPoint conversion, templates, animation configuration, and validation.
- [Perfect Freehand](https://github.com/steveruizok/perfect-freehand) is an Excalidraw dependency used to render pressure-sensitive pen outlines in the whiteboard review.

The workflow runs locally without paid APIs or hosted rendering. This repository is available under the [MIT License](LICENSE). The upstream dependencies retain their respective licenses.

## Windows font setup

On Windows run the bundled `.agents/skills/sketchboard-slides/scripts/ensure-fonts.ps1 -Mode Sketch` before authoring and PowerPoint export. Use `-Mode Formal` for formal decks or `-Mode Hybrid` to check all four primary families. The example builder runs this automatically. Sketch uses Nanum Pen for Korean and Segoe Print for Latin text and numbers. Formal uses Malgun Gothic and Arial. The installer checks the installed families and registers missing fonts for the current Windows user. Nanum Pen ships with its OFL license. For missing Microsoft fonts, use `-LicensedFontDirectory` with an authorized local Windows font source. Restart an already-open PowerPoint instance if its font picker is stale. Run the same check on the playback PC.

From the repository root, check the presentation PC with:

```powershell
& ./.agents/skills/sketchboard-slides/scripts/ensure-fonts.ps1 -Mode Sketch -CheckOnly
```

Omit `-CheckOnly` to install missing fonts. The Windows builder and the approved export of revisions that contain `font-mode.txt` invoke the installer automatically.
