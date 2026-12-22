const boardWidth = 1280;
const properties = ['x', 'y', 'scaleX', 'scaleY'];

function validate(shots) {
  if (!Array.isArray(shots) || !shots.length) throw new TypeError('Camera shots are required');
  let previous = -1;
  for (const shot of shots) {
    if (!Array.isArray(shot) || shot.length !== 4 || !Array.from(shot).every(Number.isFinite)) {
      throw new TypeError('Each shot must be [timeMs, left, top, width] with finite values');
    }
    if (shot[0] <= previous) throw new RangeError('Shot times must strictly increase');
    if (shot[3] <= 0) throw new RangeError('Camera width must be positive');
    previous = shot[0];
  }
  if (shots[0][0] !== 0) throw new RangeError('Camera track must start at 0 ms');
  const [, x, y, width] = shots.at(-1);
  if (x !== 0 || y !== 0 || width !== boardWidth) {
    throw new RangeError('End on the full board [timeMs, 0, 0, 1280] for flat export');
  }
}

/** Compile [timeMs, left, top, width] shots for add_camera_keyframes_batch.
 * Leave time after the final shot in clipEnd for a full-board reading hold. */
export function cameraTrack(shots, clipEnd) {
  validate(shots);
  if (!Number.isFinite(clipEnd) || shots.at(-1)[0] > clipEnd) {
    throw new RangeError('clipEnd must be finite and include every shot');
  }
  return shots.flatMap(([time, x, y, width]) => {
    const scale = width / boardWidth;
    return [x, y, scale, scale].map((value, i) => ({
      time, property: properties[i], value, easing: 'easeInOutCubic',
    }));
  });
}

/** Check player frames shaped as [[left, top, width, height], properties].
 * Check the full track at display frame times, including the final hold. */
export function verifyCamera(shots, frames, fps = 30) {
  validate(shots);
  if (!Number.isFinite(fps) || fps <= 0) throw new RangeError('fps must be finite and positive');
  if (!Array.isArray(frames) || !frames.length) throw new TypeError('Player frames are required');
  const last = Math.round(shots.at(-1)[0] * fps / 1000);
  if (frames.length <= last) throw new Error('Missing camera rectangle at frame ' + last);
  let segment = 0;
  for (let index = 0; index < frames.length; index++) {
    const camera = frames[index]?.[0];
    if (!Array.isArray(camera) || camera.length !== 4) {
      throw new Error(`Missing camera rectangle at frame ${index}`);
    }
    const time = index * 1000 / fps;
    while (segment + 1 < shots.length && shots[segment + 1][0] <= time) segment++;
    const a = shots[segment], b = shots[segment + 1] ?? a;
    const u = a === b ? 0 : (time - a[0]) / (b[0] - a[0]);
    const eased = u < .5 ? 4 * u ** 3 : 1 - 4 * (1 - u) ** 3;
    const [x, y, width] = [1, 2, 3].map(i => a[i] + (b[i] - a[i]) * eased);
    const expected = [x, y, width, width * 9 / 16];
    if (expected.some((v, i) => !Number.isFinite(camera[i]) || Math.abs(camera[i] - v) > .5)) {
      throw new Error(`Camera mismatch at frame ${index}: expected [${expected}], got [${camera}]`);
    }
  }
  return true;
}

/** Translate the parts of one object together, landing at their authored SVG positions. */
export function objectTrack(moves, elements, clipEnd) {
  const known = new Set(elements.map(el => el.id)), seen = new Set(), keys = [];
  for (const { ids, offsets } of moves) {
    if (!Array.isArray(ids) || !ids.length) throw new TypeError('A move requires element ids');
    if (!Array.isArray(offsets) || offsets.length < 2 || offsets[0]?.[0] !== 0) {
      throw new TypeError('Provide at least two offsets starting at 0 ms');
    }
    let prev = -1;
    for (const offset of offsets) {
      if (!Array.isArray(offset) || offset.length !== 3 || !Array.from(offset).every(Number.isFinite) ||
          offset[0] <= prev || offset[0] > clipEnd) {
        throw new RangeError('Expected increasing [timeMs, dx, dy] offsets within the clip');
      }
      prev = offset[0];
    }
    const [, dx, dy] = offsets.at(-1);
    if (dx || dy) throw new RangeError('End on [timeMs, 0, 0] for flat export');
    for (const targetId of ids) {
      if (!known.has(targetId) || seen.has(targetId)) throw new Error('Unknown or repeated moving element ' + targetId);
      seen.add(targetId);
      for (const [time, x, y] of offsets) {
        for (const [property, value] of [['translateX', x], ['translateY', y]]) {
          keys.push({ targetId, time, property, value, easing: 'easeInOutCubic' });
        }
      }
    }
  }
  return keys;
}
