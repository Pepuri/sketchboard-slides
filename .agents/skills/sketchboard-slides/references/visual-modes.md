# Visual modes

Choose a composition that demonstrates the idea. A request and response need distinct directions. A state change benefits from a stable object with visible before and after values. For an architecture lesson, show where an operation happens and what crosses each boundary. Preserve the same example and semantic colors across pages. Choose another layout when the question changes.

## Select a mode

Respect a supplied template or an explicit mode. Treat “half and half”, “mixed”, “반반” or “포멀 제목에 필기” as Hybrid. “Full whiteboard”, “완전 스킬” or “전부 손글씨” means Sketch. “Formal” or “포멀” means Formal. Use Hybrid for a new instructor-led course with no other direction, Sketch for whiteboard explanations and Formal for conventional reporting. Continue the mode of an existing revision unless the request changes it.

When the user points to a prior course, inspect original slides in presentation order. Sample a concept introduction, a diagram, a procedure and a result. Compare the visible rendering with the actual Latin and East Asian typefaces in text runs, layouts and themes. Record the recurring hierarchy in local working notes. Keep source content and identifying details private.

## Hybrid

Use the same printed chapter line, main title and footer across a lesson. Choose where handwriting teaches something. A question used as the page title stays printed. The same question beside an arrow can be handwritten. A product name in a procedure stays printed. A short conceptual label in a sketch may use handwriting. Assign the role by function even when two strings are identical.

| Content | Default lettering | Builder textRole |
| --- | --- | --- |
| Chapter, page number, main title, subtitle | Malgun Gothic / Arial | `section`, `number`, `title`, `subtitle` |
| Reading text, step, exact label, product or UI name | Malgun Gothic / Arial | `body`, `step`, `label`, `product`, `ui` |
| Tables, quantities, dates, units, captions, citations | Malgun Gothic / Arial | `table`, `number`, `caption`, `source` |
| Literal command or query | Consolas with Korean fallback | `code` |
| Concept sketch, arrow verb or short spoken definition | Nanum Pen Script / Segoe Print | `diagram`, `action`, `definition` |
| Instructor question or marginal note | Nanum Pen Script / Segoe Print | `question`, `annotation` |

Choose the balance for each page. There is no percentage target.

- **Concept page.** A bold, centered printed question establishes the topic. Let the diagram carry most of the explanation. Use handwriting for short actions, connections and the teacher's closing line.
- **Practical page.** Print the procedure, interface, values and evidence. Add one handwritten question or pointer near the decision. A reader should still be able to reproduce the procedure with that note hidden.
- **Reference page.** For a dense table, detailed formula or client decision, switch the whole page to Formal. For an extended live drawing, switch it to Sketch. Retain the same example, orientation and color meanings across transitions.

For a 16:9 workshop, useful starting points in PowerPoint are 27–29 pt bold navy titles, 15–18 pt printed body text, 19–24 pt handwritten notes and a slightly larger closing question. Try a fine footer rule and one teal ink accent. Use the source hierarchy when present. Measure and scale for the actual canvas instead of treating point sizes as CSS pixels. Place technical values beside a handwritten explanation in separate editable labels.

Use the [role mapping and page controls](workflow.md#mix-print-and-handwriting) in the paginated builder. Run the [lettering check](review.md#verify-the-lettering) to verify both families on a mixed page.

## Sketch

Make the completed board look drawn by the same hand throughout. Follow one concrete object, action or decision. Use expressive editable strokes for actors, devices and states. Give annotations room beside the thing they explain. Consult official geometry and usage terms when identity matters. Use an intact permitted mark when needed or draw how the service works and label it. Keep the illustration through the final hold.

Draw in plausible contact order. The nib follows the growing path around corners and lifts between disconnected strokes. Use [whiteboard direction](whiteboard.md) for lettering, audio and camera details. Keep supporting labels editable. Use Nanum Pen Script for Hangul (Windows family `Nanum Pen`) and Segoe Print for Latin and numerals. Respect explicit template fonts. Check mixed labels after font loading, including consonant placement and digit width. Keep the real letters editable for titles, keywords, figures and captions. A custom path can bypass the specified font even if the browser reports every text node correctly. Avoid assembling Hangul from geometric strokes. Put the writing gesture in a separate underline, bracket or circle with visible clearance from the glyphs.

Inspect a real headline, a short keyword and a mixed measurement side by side at playback size. Compare visible ink height, baseline, spacing, final consonants, numeral weight and punctuation. Split a mixed label into adjacent editable runs when one script dominates. Adjust the size or baseline of that run using rendered bounds. Shorten crowded copy or widen the drawing before shrinking text. Limit emphasis to the word that changes the interpretation. Run the [lettering check](review.md#verify-the-lettering) and inspect the artwork too.

For inspiration, `examples/duplicate-orders/revisions/v6/review.html` follows a receipt through three scenes. Its receipt text can cross the contour. Fit the actual label to the drawing, for example `주문 41` when the number identifies the order. Borrow the continuity and build with the current player. Archived players can stall at the first frame. For current native conversion inputs see [native ink](native-ink.md).

## Formal

Use the required master, aligned geometry, consistent line weights, intact permitted service icons and conventional editable text. Default to Malgun Gothic for Korean and Arial for Latin and numerals. Use restrained native effects to reveal a dependency or change. Start silent without a pen cursor. Keep the message legible when paused.

## Comparison

Keep the example, technical claims, audience and meaningful cue times fixed. Compare the same two frames in each requested mode, preferably a concept drawing and a procedure. Give each mode its own preview and digest. Identify both mode and revision when obtaining approval for a release.
