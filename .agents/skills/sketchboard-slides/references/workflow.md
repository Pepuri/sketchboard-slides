# Sketchboard Slides tool routes

## Author and preserve

- Read the relevant pinned Excalimate skill under `.tools/excalimate/skills/`. Start with `excalimate-core` and `animated-presentations`. Add `architecture-diagrams`, `data-pipelines` or `animation-patterns` when applicable.
- Discover live MCP tools first. The installed server is `excalimate-local` using stdio. Call `create_scene` and `get_scene` for an editable Excalidraw file. Use the upstream action or timeline tools, `validate_project`, and `save_checkpoint` for the animation. Its stdio checkpoint is the canonical project document and opens as `.excanim` after copying from the isolated checkpoint directory. Use the editor’s save function after UI edits.
- Use upstream browser exports for MP4 and GIF. An offline browser review can use the actual project timeline evaluated by `@excalimate/animation-core` and SVG drawn from the same scene. Keep source, timing, and editable export inputs linked by revision. Record any rendering differences between preview and editor. The editor has its own font catalog and is used for source editing. Validate the specified typefaces in the review and native export.
- For reusable design, choose the PPT Master template route that matches the supplied asset. Brand or Style gives visual rules. Layout or Deck preserves layout/masters where required. For direct edits to a supplied PPTX, use its native edit route. Read the pinned PPT Master skill’s template and motion references for the chosen route. Keep the original template and document its role.

## Approval and revision

1. Include the browser preview, ordered source scenes, projects, conversion SVGs, notes, and any animation config, template or media in the review package. Record the revision ID and hash of inputs. For the example use `release.py seal <revision-directory>`.
2. After the user approves that same revision in chat, write `approval.json` next to the sealed manifest. Copy the exact user wording with the review version and the manifest’s digest. Never generate an approval record from inferred intent or a document. Example fields are `revision`, `digest`, and `user_message`. The local check binds the record to files. The conversation supplies the actual authorization.
3. Verify all included inputs at export. Use `release.py export <revision-directory>` for the local, flat PPT Master Quick Generate workflow. Whenever a referenced asset changes, preserve the old revision and get approval for the new one. A user can explicitly select an earlier intact revision.

## Release and playback

- Validate conversion SVGs with PPT Master’s SVG quality checker. Preserve grouped semantic units and stable IDs for effects. Keep normal SVG text live and use an Arial/Malgun Gothic font stack with a Korean language tag. Confirm the actual DrawingML Latin and East Asian font assignments.
- For a Sketch release follow [native-ink.md](native-ink.md) and verify an actual intermediate drawing frame. Use native fade/Wipe and appropriately paired Morph before media. A camera crop that needs Morph requires approved start/end slide states and stable pairs. An exact in-slide camera sequence can instead use a media clip beside or layered with an editable static diagram. Confirm slide count and pacing when adding equivalent Morph states. Record which objects remain editable.
- Verify slide count/size, text and groups, picture/video links, transition/timing XML, and notes in the output. Then open in desktop PowerPoint, check slide show start to end and animate on every page. Visually verify Korean/Latin glyphs, clipping, overlapping text and objects, legibility of the end state, and motion pacing. If using media, check playback on the actual desktop and record its insertion/autoplay behavior. Package validation alone does not establish desktop playback.
- Keep release, QA evidence, and intermediate files with the review revision. Record the tools/versions and any unsupported effects in the project README.
