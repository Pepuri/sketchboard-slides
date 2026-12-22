# Visual storytelling and direction

## Read the reference at two scales

When a user points to a creator or a particular timestamp, identify the requested quality in observable terms. Start with the whole explanation, then study the local movement. Keep a short working record alongside the storyboard.

1. Map the opening promise, the major sections, the question that connects each pair and the final payoff. For a long video, use chapters and available captions to locate the changes. Inspect the beginning, middle, late sections and ending visually. Include the transitions between different kinds of material.
2. Around the supplied time, watch enough of the preceding action to identify the question. Continue until the shot resolves. Compare frames before, during and after each move. Record what stays fixed, what changes, where the eye lands and how long the result can be read.
3. Separate evidence. Chapters and transcripts establish sequence and spoken ideas. Frames establish composition. Playback establishes timing, sound, cuts and continuous movement. Report whether coverage was continuous, sampled or text-only and identify any inaccessible portions.
4. Translate observations into original decisions. For each important technique, name the specific beat in the new lesson where it helps and the intended effect. Keep the user's facts, brand and fonts. Create original artwork and copy. Keep third-party footage, presenter likenesses, voices and transcripts out of the package.

### Worked reference study

The chapter sequence and selected views of Data With Baraa's [The Data Movie 2](https://www.youtube.com/watch?v=bp6fwMwcCdU) illustrate these choices. This is an example of a reference pass. Use the user's own reference when provided.

| Moment | Observation | Transfer to a different subject |
| --- | --- | --- |
| [Opening](https://www.youtube.com/watch?v=bp6fwMwcCdU&t=7s) and [early limit](https://www.youtube.com/watch?v=bp6fwMwcCdU&t=209s) | A familiar task grows until marks on the drawing expose a limit. | Begin with the result someone expects. Mark the precise place where that expectation fails. |
| [Transformation](https://www.youtube.com/watch?v=bp6fwMwcCdU&t=3460s) and [storage](https://www.youtube.com/watch?v=bp6fwMwcCdU&t=5505s) | An existing route survives as new operations, workers and destinations appear around it. | Keep a recognizable baseline in frame through the move. Let a new branch grow from a visible handoff. |
| [Comparison](https://www.youtube.com/watch?v=bp6fwMwcCdU&t=6884s) and [roles](https://www.youtube.com/watch?v=bp6fwMwcCdU&t=7725s) | Aligned alternatives expose a difference. People appear where the work changes hands. | Match the scale and input on both sides. Place the responsible person at the decision. |
| [Chapter break](https://www.youtube.com/watch?v=bp6fwMwcCdU&t=10876s) and [wide comparison](https://www.youtube.com/watch?v=bp6fwMwcCdU&t=12079s) | A change of visual register marks a chapter. A wider view restores the relationships. | Reserve a hard cut or a brief title for a new question. Pull back to show the consequence of a detail. |
| [Automation](https://www.youtube.com/watch?v=bp6fwMwcCdU&t=14003s), [event path](https://www.youtube.com/watch?v=bp6fwMwcCdU&t=14276s) and [close](https://www.youtube.com/watch?v=bp6fwMwcCdU&t=15491s) | A familiar workflow becomes a sequence of highlighted operations before the presenter returns. | Follow one event, change the receiving state at arrival, then return to the original task and its outcome. |

## Outline the causal sequence

Choose an object with a persistent identity, such as a book number, a request ID or an invoice. Write the first question in the audience's language. Draw what they expect to happen. Show the first observable exception, then introduce the smallest change that explains or resolves it. Test the change against the same example. Let a remaining limitation motivate the next section. End by answering the opening question with evidence on the board.

For technical architecture, label the action on the route, the item that crosses the boundary and the resulting state. Distinguish an attempted action from completion. For a kickoff, connect the worked example to actual scope, owners, dates, acceptance evidence and decisions. Label projected outcomes as plans. For a comparison, hold input, order, scale and position steady while varying the decision under discussion.

**Transition test.** Read the last action of one scene and the first question of the next aloud. If the connection needs a product list or a new unrelated example, add the missing visible cause or remove the detour. Carry at least one recognizable feature across the cut. Reuse its silhouette, color, ID or screen position.

## Compose and time the shot

Give each beat a question, a visible action, an anchor, a camera cue, a result and time to read it. A locked camera is often enough. Use a different shot only when it changes what the audience can understand.

- **Wide to detail.** Establish endpoints and direction. Finish the approach before revealing the small change. Retain a landmark on the edge. Avoid zooming into empty space or chopping the relevant label in half.
- **Follow a handoff.** Track along the route as the destination becomes relevant. Leave room in front of the motion. Keep the source visible until the direction is clear. Place a small character, tool or hand at the point of action when ownership matters.
- **Reveal and compare.** Let the ink finish, mark the exception once, then give the result a quiet beat. Use an accent with a stable meaning. Pull back to the common view for comparison or the final decision.
- **Cut or reset.** Use a matched cut when the same object enters a new setting. A short chapter title or a shift to a dark process view can signal a new level of detail. Keep the route readable while a single highlight travels. Change the destination only on arrival. Use the [object track](workflow.md#direct-the-camera) to move a group or a highlight along the route.
- **Presenter and voice.** If an authorized presenter track is supplied, use it for the opening promise, pivots or conclusion. Place an inset in negative space and move it at a cut if it would cover evidence. Time narration to the action. Without narration, test whether the sequence still explains itself when muted.
- **Illustration and lettering.** Give objects a distinctive silhouette, one or two functional details and a consistent line weight. Restrained marker fills, short offset shadows or hatching can separate planes. Keep texture behind the ink. Follow the [selected fonts](visual-modes.md) and [pen contact rules](whiteboard.md#recorded-pen-audio).

Try a short settling pause, a single eased move and a still reading interval. Adjust by watching at normal speed and reading the actual text aloud. Avoid a new sentence, a camera move and a new stroke all competing at once. Keep predictions hidden in captions and navigation until the evidence appears.

### Example shot sheet

A staff member sees that book 42 was returned. Why is it missing from the shelf? These times illustrate pacing for a single beat in a longer lesson.

| Time | Visible action | View and reason |
| --- | --- | --- |
| 0–2 s | The desk scans book 42 and records the return. | Establish the desk, cart and shelf in a wide view. |
| 2–3 s | The book stays on the cart. | Move toward the cart and shelf, keeping the book in view. |
| 3–5 s | Mark the empty shelf position. | Hold still so the viewer can see why the return record is insufficient. |
| 5–6 s | Restore the desk and its display. | Pull back to connect the two observations. |
| 6–9 s | Ask which event would verify the book's location. | Hold the board. Open the next scene on the same book at the shelving scan. |

For the paginated builder, put the following fields on a scene. Each entry gives milliseconds, left, top and visible width in 1280 × 720 board coordinates. The height follows 16:9. Repeated rectangles create holds.

```js
clipEnd: 9000,
shots: [
  [0,    0,   0, 1280],
  [2000, 0,   0, 1280],
  [3000, 500, 135, 760],
  [5000, 500, 135, 760],
  [6000, 0,   0, 1280]
]
```

Adjust the rectangle to the actual illustration. Use [workflow](workflow.md) for supported motion. Inspect the entry, midpoint, landing, first reveal and return using [browser review](review.md). Verify the sequence both with sound and muted, including the cut to the next scene.
