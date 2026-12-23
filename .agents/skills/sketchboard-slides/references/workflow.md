# Local authoring and release

## Find the working checkout

An installed skill can contain just instructions, assets and helpers. From the project or the skill directory, look up the tree for `scripts/release.py` and `.tools/excalimate/`. On Windows, also check `D:\<user>\technical-presentation` or a separate `sketchboard-slides` checkout when present. Verify the tools for the chosen route before use. The builders and release tool import helpers under the checkout's `.agents/skills/sketchboard-slides/`. If that copy differs from the installed skill, check which implementation the command will actually run.

Keep the storyboard, source links, scene files, animations, browser review and release inputs in a separate topic folder with named revisions. Preserve published or reviewed files and the source needed to reproduce each. A review of an existing HTML file alone can use the [frame helper](../scripts/review-frames.mjs) from either installation.

On Windows run the skill's [font helper](../scripts/ensure-fonts.ps1) before authoring and export. Use `-Mode Formal`, `-Mode Hybrid` or `-Mode Sketch`, adding `-CheckOnly` to inspect without installation. It registers missing families for the current user. Nanum Pen is bundled with the OFL. Use `-LicensedFontDirectory` only with an authorized local source for missing Microsoft fonts. Check the playback PC too. If PowerPoint's font picker is stale, reopen it after saving work.

## Choose a route

- **Instructor-led slides and matching HTML.** Default to [instructor-led ink](instructor-led.md). The paginated builder accepts `lesson` on every page and compiles a shared click plan. Begin with `examples/click-lesson/storyboard.mjs`. The plan supplies the steps, durations and holds. Keep ordinary slides on a fixed camera.
- **Continuous paginated explanation or previous timeline revisions.** From the checkout, `node examples/fabric/build-review.mjs vN <topic>` reads `examples/<topic>/storyboard.mjs`. Use a lowercase topic slug matching `^[a-z][a-z0-9-]*$`, such as `return-desk`, and an unused revision such as `v1`. Export the scene array as default, with named `mode` (`'formal'`, `'hybrid'` or `'sketch'`) and `reviewTitle`. Use zero-padded page keys in presentation order. Use `language = 'en'` for English review controls. Korean is the default. See `examples/duplicate-orders/storyboard.mjs` for a working shape. The builder uses a 1280 × 720 canvas, 30 fps, milliseconds for `steps`, `inkDurations` and `clipEnd`, and an isolated Excalimate stdio session. A time of zero is static. Include at least one timed reveal per scene. Unfilled lines and arrows receive stroke progress. The other elements use opacity. Set the end after the last effect plus its reading hold. Its player projects camera, opacity, drawing progress and translations. For rotation extend the renderer and compare against the editor.
- **Continuous board or video lesson.** Adapt the scene and timing from `examples/whiteboard/` into the topic. Its player includes object travel, chapters and captions. The sample is silent and has no conversion SVGs. Add the [recorded track](whiteboard.md#recorded-pen-audio) for audible Sketch and prepare separate editable conversion inputs if PowerPoint is wanted. Use upstream browser exports for requested MP4 or GIF.
- **Template or existing PPTX.** Consult the pinned PPT Master skill in `.tools/ppt-master/skills/ppt-master/` for the relevant route. Brand or Style supplies visual rules. Layout or Deck retains required layouts and masters. Use its native edit route for direct edits. Retain the original template. Include it and the ordered inputs in the review digest for that route.

For direct Excalimate work, consult the live `excalimate-local` schemas and `read_me`. Use the relevant pinned guides under `.tools/excalimate/skills/`, starting with `excalimate-core`. Preserve existing work before replacing a scene. Use `create_scene` and `get_scene` for a new editable scene. Prefer managed actions for standard moves and reveals, inspect `get_action_sequence`, and use explicit keyframes for precise stroke timing. Set the clip range, run `validate_project` and save a uniquely named checkpoint. Copy the stdio checkpoint from its configured temporary directory as `.excanim`. Save any subsequent editor changes from the editor. For an offline player, evaluate the actual timeline with `@excalimate/animation-core` and use the same scene geometry.

## Mix print and handwriting

Use `export const mode = 'hybrid'` for a lesson with both kinds of lettering or different modes across pages. On a Hybrid page set `customData.textRole` when creating each editable text element. See the [role table](visual-modes.md#hybrid) and [resolver](../scripts/lettering.mjs). An unmarked label stays printed. The builder keeps its existing Sketch default for storyboards without a declared mode.

```js
export const mode = 'hybrid';
heading.customData = { ...heading.customData, textRole: 'title', bold: true };
prompt.customData = { ...prompt.customData, textRole: 'question' };
amount.customData = { ...amount.customData, textRole: 'number' };
product.customData = { ...product.customData, textRole: 'diagram', lettering: 'formal' };
```

In Hybrid use `customData.lettering` of `formal`, `sketch` or `code` only when the role needs an exception. Split a technical value and a spoken note into separate elements. Set a scene's `mode` to `formal` or `sketch` for a whole-page exception within a Hybrid deck. Formal pages play silently. Hybrid and Sketch pages share the ink renderer. Check Consolas separately when using the code role. The font helper checks the four primary families for Hybrid.

The builder writes a unique `label-<element-id>`, the role and the selected lettering into Hybrid SVG text. Keep these IDs intact and distinct from other element IDs. Text is editable in the scene. The browser and conversion SVG use the chosen font stacks. Inspect the actual editing application separately because its font menu may differ.

From the checkout, run `node scripts/test-lettering.mjs` and `node examples/fabric/build-review.mjs v1 lettering-modes` with an unused revision number. The three-page comparison reuses a single drawing. Inspect the clock, title, shelf note and final explanation when switching modes.

## Direct the camera

Use the [shot sheet](visual-storytelling.md#example-shot-sheet) for a worked example. On a paginated scene choose either `shots` or the legacy `zoom` preset, or omit both for a locked view. The [camera helper](../scripts/camera-track.mjs) requires strictly increasing times starting at zero, a positive viewport width and a last rectangle covering the full board. Allow a quiet reading hold before `clipEnd`. Fit the important ink inside the viewport throughout. Start with `node scripts/test-camera-track.mjs` to check the helper.

The builder writes eased camera keys to Excalimate and checks the evaluated viewports throughout playback. Browser pan and zoom do not automatically become PowerPoint moves. The flat SVG represents the full board. Inspect the handoff to the next page and plan approved native equivalents separately. For a traveling object, draw its editable parts in their final positions. Add one entry to `moves` for the whole object. Give all its parts the same offsets relative to those positions.

```js
moves: [{
  ids: ['book-cover', 'book-number'],
  offsets: [[0, -480, 0], [1600, -480, 0], [2100, -240, -85], [2650, 0, 0]]
}]
```

Each waypoint contains milliseconds, horizontal offset and vertical offset. Use existing element IDs exactly once. Start at time zero and finish at zero displacement. Check the actual object and its label in transit, at the landing and in the flat output. The browser and Excalimate render travel. Native PowerPoint needs a separately prepared path or matched states. See `examples/return-desk/storyboard.mjs` for the complete example.

## Seal and release

For the flat PPT Master Quick Generate route, run the following from the checkout with `$rev` set to the revision directory. The project Python environment includes the conversion dependencies.

```powershell
$python = '.\.tools\ppt-venv\Scripts\python.exe'
& $python scripts/release.py check $rev
# After resolving issues and inspecting the browser preview, seal once before handoff.
& $python scripts/release.py seal $rev
```

- The tool requires `review.html` and at least one top-level `svg_output/*.svg`. It hashes those inputs plus existing `font-mode.txt`, `animations.json`, `design_spec.md`, `spec_lock.md` and files in `scenes/`, `animation/`, `svg_output/`, `notes/`, `media/` and `templates/`. Confirm the expected files are present, ordered and self-contained. Match scene, animation, SVG and note stems. The shared `animation/lesson.json` spans all pages and is included in the digest. Keep QA evidence under `validation/`. A preview alone can be reviewed without a release package.
- Once the user explicitly approves this reviewed revision for PowerPoint in chat, create `approval.json` beside `review-manifest.json` with the exact `revision`, `digest` and verbatim `user_message`. The conversation supplies authorization. The file check binds it to the reviewed inputs. The user can select an earlier intact revision. Never infer approval or copy it across revisions.
- Run `& $python scripts/release.py export $rev` only with that approval. The tool rechecks the manifest and conversion inputs and refuses to overwrite an existing release. Preserve prior outputs when repairing an export. Other release routes need the same approval and input verification.

## Verify delivery

Check slide order and size, live text, groups, notes, fonts, media relationships, transition and effect timing against the reviewed inputs. For Sketch use [native ink checks](native-ink.md). For camera moves use Morph between approved, matched states where suitable. Agree on any added states, pacing or local clip needed to reproduce motion. Record editability and any differences.

Run the slide show from start to finish in desktop PowerPoint when available. Exercise every page, Korean and Latin type, reading holds, audio and media autoplay. Record the actual tests, tool versions and limitations alongside the release. Package inspection alone cannot establish desktop playback.
