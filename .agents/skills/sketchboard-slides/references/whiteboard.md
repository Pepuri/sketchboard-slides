# Whiteboard explainers

For a paginated presentation, start with [instructor-led ink](instructor-led.md). Carry the same drawing order, text speed and sound into PowerPoint. For continuous whiteboard playback follow the timing guidance below.

## Write visual beats

Plan the sequence using [visual storytelling and direction](visual-storytelling.md). Create original drawings for this topic. For each beat decide what the learner wonders, which object changes, what to infer and what must stay visible. Start at the event. In a retry lesson the shopper taps once, the receipt appears, the response goes missing and the same request returns. The learner can distinguish two attempts from two committed orders by watching the receipt IDs.

Follow a visible anchor through a move or pan. Keep enough context to recognize the origin and destination. Let the audience read the result before changing the viewport. Use the camera when following an event would otherwise be difficult. For worked examples of Korean strokes, moving objects, camera and captions, inspect `examples/whiteboard/` in the checkout.

## Draw the lesson

- Represent focal illustrations and ink accents as ordered centerline pen paths. Animate Excalimate `drawProgress` on the underlying points. Stagger strokes in plausible writing order. Keep specified lettering as actual text. If the user explicitly wants letters drawn stroke by stroke, use approved handwriting samples or licensed single-line glyphs, compare the result with the selected typeface and flag any substitution. Describe a text fade or masked image accurately if used.
- Keep short keywords on the board, longer copy in editable captions or notes. Keep an editable text counterpart for any drawn word. Use the [mode's typefaces](visual-modes.md) and retain transcripts and any required license credits.
- Draw arrows from the origin to the destination. Keep the stable anchor visible across successive reveals. Synchronize highlights to conclusions and hold a readable terminal view. For a long lesson, finish and play one representative sequence before propagating its treatment. Use [browser review](review.md) and open the source animation in Excalimate when editor use is part of the handoff.

## Recorded pen audio

Sketch and Hybrid default to recorded pen sound during visible drawing without narration. Keep formal pages silent in a mixed lesson. Honor requests for silence. Import `penTrack(frames, targets, fps = 30)` from [pen-track.mjs](../scripts/pen-track.mjs). It returns a mono PCM WAV buffer. Each frame is `[camera, properties]`. Each target's properties begin with `[opacity, drawProgress]` in the same order as the targets. Use the actual playback rate. Growing visible line, arrow and freedraw targets supply contact intervals. Tag filled paint with `customData.filled`. The audio helper does not resolve occlusion or viewport clipping. Avoid drawing offscreen and filter out masked or off-camera contact before rendering the WAV. For a silent Sketch build, omit the WAV and its player controls and verify that no playback or export step expects audio. Check that pen lifts, text fades, camera moves alone and reading holds stay silent.

Embed the track in downloadable HTML with a mute control. Keep the WAV and [recording credit](../assets/pen-paper/SOURCE.txt) with the release inputs. For a sound-only revision preserve artwork, camera, captions and timing. Compare the old and new scene geometry and frame sequences, then test playback, mute, seeking, page changes and the final hold.
