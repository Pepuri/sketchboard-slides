# Whiteboard explainers

Use this mode for a request inspired by an animated lesson or live board drawing. Read the supplied reference or view the supplied frames, and identify how it teaches. Build original drawings and lettering for the chosen topic.

## Write the visual beats first

For each beat note what the learner is wondering, what appears or changes, what the viewer should infer, and what needs to stay on screen. Start where the story starts. For a retry lesson that might be the moment a shopper taps an order button. Build the rest of the architecture as it becomes relevant. An outline of system components alone gives no reason for the camera or the objects to move.

Give the learner a visual anchor to follow, such as the same request envelope, order number, or key. Show movement when the object actually changes location or state. Use the viewport to stay on the relevant event, pan from a known origin to a meaningful destination, and hold after the reveal so the learner can read it. Keep enough of the existing scene or an identifying mark to preserve continuity through a pan.

## Draw and time the lesson

- Draw the focal illustrations and hand-written keywords as ordered centerline pen paths. Run Excalimate `drawProgress` on the underlying line points. Stagger each stroke in writing order so bends and multi-stroke Hangul actually form under the pen. Use real freehand or compatible single-line glyph data where available and clear the license before reuse. A text box fading or a mask sliding across a font can serve as a supporting reveal, but report it accurately.
- Put captions and longer text in editable type, following the user's Hangul and Latin typefaces. Keep short handwriting on the board and full sentences in captions or notes. If a handwritten keyword must remain editable as text for PowerPoint, retain its typed counterpart in the editable still, notes, or transcript.
- Write, draw, move, hold, and transition in the order the explanation is delivered. Draw direction arrows from origin to destination. Use brief highlights for conclusions and give different semantic roles consistent colors. Keep the terminal view legible.
- Use `examples/whiteboard/` to inspect a worked example of original SVG pen paths projected from an Excalimate timeline. The existing sample includes sequenced Korean strokes, moving request objects, pan/zoom, and captions. A different topic gets its own drawings and beat sheet.

## Review and export choices

Finish one representative continuous sequence before applying the treatment to a long deck. Use review feedback on the illustration detail, lettering, and the purpose of each camera move to set the design bar. Play it at normal speed, check an intermediate drawing frame, confirm a moving object retains its meaning, and compare the camera during movement and after the hold. Include seeking and captions. Default to pen sound without narration in Sketch; honor a request for silence. For letterforms that do not match the chosen handwriting face, keep the real glyph and draw its underline. Open the source animation in Excalimate as well when editing there is part of the handoff.

Use native PowerPoint animation for reveals that survive the conversion. For exact pen order, timing, or a continuous camera move, keep the animation as an editable source project, use an approved MP4 in the presentation, and retain an editable PowerPoint still where useful. If 100% native editability is required, decide which motion can be approximated before approval. Verify final playback after approval.


## Recorded pen audio

Import `penTrack(frames, targets, fps = 30)` from the skill's `scripts/pen-track.mjs`. The result is a mono PCM WAV buffer. Each frame is an array containing the camera state and an array of [opacity, drawProgress] pairs in target order. A rising drawProgress on a visible ink line, arrow or freedraw target supplies the contact interval. Tag filled paint regions with `customData.filled`. Use the actual playback frame rate. Retain the recording credit next to exported media. For a sound-only revision compare the old and new scene geometry and frame sequence, then play the downloaded HTML, test mute and slide changes, and verify silence during the final hold.
