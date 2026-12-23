# Review what the learner sees

For an audit, report findings with page, time, evidence and impact. For a build or requested fix, correct the source and recapture before handoff. Keep the requested scope, especially for a sound-only change.

For [instructor-led ink](instructor-led.md) compare the rendered motion at each click in both HTML and PowerPoint. The frame helper supports the lesson player and samples every click with `--motion`. Check text box width, final word timing and the first silent hold. Compare a native video test with the actual slide show when available.

## Capture the actual player

For the checkout's paginated and continuous players run the [frame helper](../scripts/review-frames.mjs) from the checkout. Set `$rev` to the folder containing the generated `review.html`. For a standalone skill use its absolute script path.

```powershell
node .agents/skills/sketchboard-slides/scripts/review-frames.mjs $rev --mobile --motion
```

The helper uses local Playwright and headless Edge or Chrome offline. It also accepts `--playwright <module-directory>`, `--browser <executable>` and `--out <new-folder>`. Use a separate output path for read-only projects. Use `--motion` to sample the start, midpoint and end of each continuous camera move or paginated object translation in the evaluated frames. A change of direction with no pause can form a single move. Inspect such turns separately. Omit `--mobile` for desktop alone. For another player or unavailable dependencies, inspect equivalent frames directly in the browser.

Open the PNGs in the reported directory. The tool seeks after navigation, waits for fonts and samples a growing stroke or transition and the last frame of each page or chapter. `frames.json` records the HTML digest, times, camera and potential issues. A label can be cropped, covered by a fill or crossed by a stroke inside the slide. These are approximate checks. Intentional crops during pans can trigger warnings. Sampling can miss a reveal or a completely offscreen object.

For paginated reviews with `animations.json`, inspect `packageWarnings` for page order, missing files, native ink groups and mismatched WAVs. A null value means this check was skipped. Warnings are advisory. Resolve or explain relevant differences before sealing, even when the script exits successfully.

## Verify the lettering

For the paginated browser player, run the following alongside the frame capture. The same `--playwright` and `--browser` options apply.

```powershell
node .agents/skills/sketchboard-slides/scripts/check-lettering.mjs $rev
```

The [lettering check](../scripts/check-lettering.mjs) reports visible SVG text counts, actual platform fonts per page when available and approximate text collisions or clipping in the complete view. Compare the returned families with the chosen mode. A null font list means font inspection was unavailable. Missing fonts can silently change a label's width. Recheck after fixing the font source.

For Hybrid, inspect the per-label `roles` list. Verify the heading and number use print, a teacher's aside uses handwriting and all UI text matches the source. Check adjacent uses of the same word with different roles and confirm any whole-page overrides. Verify both a diagram-heavy page and a practice page. Formal pages in a mixed deck should have neither a pen cursor nor a pen audio control.

Inspect important words individually in the rendered board. The pixel estimate handles simple horizontal SVG text. A drawing of a word, a complex run, a label behind artwork or a cropped transition still needs visual inspection. Compare the real ink with the line-box warnings from frame capture. A clean report alone cannot establish that the selected lettering looks right.

## Review the sequence

Watch a full pass at normal speed. For a reference-led lesson, compare its opening question, recurring example, main turning points and closing answer with the planned sequence. Inspect both sides of each difficult cut and the entry, midpoint, landing and return of any important camera move. Check for an unexplained jump, a premature caption, an unmotivated move, a missing handoff or a change in the example's identity. Ensure play, pause, next, previous and the last reading hold behave as intended.

When the user requests a quality score, evaluate **explanation** and **visual direction** separately. For explanation, cite a specific cause, a transition, a correct outcome and any remaining ambiguity. For direction, cite an actual frame, lettering, motion and a readable hold. Record evidence, defects and changes by page and time. Repeat until the requested threshold is justified or identify the remaining gap. Never derive a subjective score from a passing script.

## Judge and repair

- **Read the scene before the notes.** Trace the example from origin to destination. Can the learner see what changed, why and what stayed the same? Match names, counts, units, arrow endpoints and decisions to the source and intended takeaway. Check any alternative branch.
- **Inspect the rendering.** Check mixed Hangul, Latin and numbers against the actual drawing boundaries. At the densest moment look for hidden text, clipped objects, crossing connectors or a premature answer. Verify the ending holds long enough to read. On mobile, seek before and after the conclusion. The paginated template synchronizes a matching takeaway with its text on the board. Time differently worded captions explicitly when they reveal the answer.
- **Play at normal speed.** Test pause, seek, resume, page changes and the complete view. Check a mid-stroke close-up, a camera move or a difficult transition at its own time. Check mute, sound alignment and silent holds when applicable. The helper runs muted and samples stills. It cannot confirm playback, audio or PowerPoint fidelity.
- **Recheck the same moment.** Fix the earliest affected source, rebuild and compare the same page and timestamp. Recheck other uses of shared artwork or layout. For reviewed inputs, use a fresh revision. For a critique only, preserve the original and explain the smallest useful fix.

When handing off a review, link the local HTML and identify the mode and revision. Invite feedback by page or timestamp. For PowerPoint follow the [seal and release procedure](workflow.md#seal-and-release).
