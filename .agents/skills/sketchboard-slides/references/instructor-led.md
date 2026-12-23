# Instructor-led ink

Use this route by default for paginated teaching. Start with a question or a stable reference point. Hold back each illustration, answer and conclusion until the instructor reaches it. A single click should complete an idea. Keep the audience on the current page until the next manual advance.

## Author the page

Use the checkout's `examples/click-lesson/storyboard.mjs` for a working example. Run `node examples/fabric/build-review.mjs v1 click-lesson` from the checkout with an unused revision number. In a new topic put a nonempty `lesson` array on every page. Plan on two to four clicks for a typical worked example. Let the explanation determine the number. For a continuous movie or a moving camera use the separate continuous workflow.

Each action is `[effect, element ID or list of IDs, start in ms, duration in ms]`. Offsets start again at zero on each click. Reuse stable scene element IDs. Keep them unique and assign each animated element exactly once. Leave only intentional anchors and page furniture outside the plan. Make the first action start at zero. The beat duration includes a short silent hold. Set `sound: false` on a page for silence.

```js
page.lesson = [
  {duration: 2300, actions: [
    ['draw', ['box-fill', 'outline', 'flap'], 0, 1160],
    ['fade', 'part-number', 1220, 190],
    ['write', 'question', 1490, 490]
  ]},
  {duration: 2100, actions: [
    ['arrow', 'destination', 0, 360],
    ['write', 'answer', 425, 810],
    ['draw', 'underline', 1270, 195]
  ]}
];
```

- **draw** takes unfilled centerlines and optional polygon fills tagged with `customData.filled`. Arrange visible paths in plausible pen order within the selection. The planner divides the centerlines at turns and moves along each part. It reveals colors over the last 200 ms or less and retains source stacking. Keep a drawing together on one click. Avoid animating an imported icon or an entire illustration with one bounding box wipe.
- **arrow** draws the shaft first, then two short head strokes. Use one directed polyline per action. Draw a cross, check or underline in actual stroke order.
- **write** reveals an editable handwritten line from left to right. A short term takes roughly 250–400 ms, a question 450–600 ms and a longer line 750–1000 ms. Start a separate underline just after its text. For true glyph stroke order obtain suitable centerline data and keep an editable text equivalent.
- **fade** suits printed text, table rows and Formal illustrations. Reveal figures in reading order and let the learner inspect the evidence before revealing the answer. For short linear marks the wipe origins are `left`, `right`, `up` and `down`. A left origin travels right. Use `appear` sparingly.
- **Formal** uses restrained reveals without pen sound. **Hybrid** prints headings, product names and data, then writes the spoken annotations. **Sketch** also writes the labels. Hybrid and Sketch record sound only over pen movement, including handwriting. Keep holds, fills and printed labels silent. Avoid a visible cursor unless requested.

## Keep HTML and PowerPoint together

[The board adapter](../scripts/lesson-board.mjs) derives scene timing and the flat conversion SVG from the lesson. [The compiler](../scripts/lesson_ink.py) reads `animation/lesson.json`, `font-mode.txt` and ordered `svg_output` pages. The offline player and [PowerPoint timing writer](../scripts/lesson_timing.py) share one list of visual effects and one embedded WAV per audible click. Each native block starts with one click effect. Concurrent effects use offsets from that click. Page turns stay manual. The Excalimate source retains editable artwork and coarse sequence timing. Review the compiled preview for exact strokes and sound.

Use the checkout's review, seal and approved export steps. The release helper verifies that rebuilding the lesson yields the reviewed HTML and binds each cue to a native object. Keep native objects in conversion order until this step. For a converted flat page, lower-level plans can select one-based top-level SVG indices after the background, or existing SVG IDs. Regenerate the preview and inspect every click after a geometry change.

## Verify playback

Run the frame helper with `--motion`. Inspect the initial state, advancing outlines, first color, text in progress, final mark and hold. Check Space and click in the offline player. Check the continuous preview separately. The console helper `lessonQC.seek(pageIndex, beatIndex, ms)` uses zero-based indices and local time. Compare the displayed type and mixed-script spacing with the native slide.

In desktop PowerPoint confirm every click, delayed cue, audio start, pause between beats and page boundary. Inspect a rendered middle frame of each difficult visual. An oversized conversion text box makes the visible writing finish early. Measure actual ink width, trim blank space in both parent and child transforms and compare visible completion again. Keep text editable. Cross-check target, direction, start, duration and WAV bytes for each click. Report remaining playback differences, including any untested environment.
