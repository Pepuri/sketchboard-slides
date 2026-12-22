import assert from 'node:assert/strict';
import {cameraTrack, verifyCamera, objectTrack} from '../.agents/skills/sketchboard-slides/scripts/camera-track.mjs';

const full = [200, 0, 0, 1280];
const shots = [[0, 80, 40, 640], [75, 0, 80, 480], full];
const keys = cameraTrack(shots, 300);
assert.equal(keys.length, 12);
assert.deepEqual(keys.slice(0, 4), ['x', 'y', 'scaleX', 'scaleY'].map((property, i) => ({
  time: 0, property, value: [80, 40, .5, .5][i], easing: 'easeInOutCubic',
})));
assert.deepEqual(keys.slice(-4).map(k => k.value), [0, 0, 1, 1]);

// At 10 fps the nearest sample to 75 ms is 100 ms, 3.2% into the cubic return.
const frames = [[80, 40, 640, 360], [0, 77.44, 505.6, 284.4], full.slice(1).concat(720),
  [0, 0, 1280, 720]].map(rect => [rect, []]);
assert.ok(verifyCamera(shots, frames, 10));
assert.throws(() => verifyCamera(shots, frames.slice(0, 2), 10), /Missing/);
assert.throws(() => verifyCamera(shots, frames, 0), /fps/);
frames[1][0][3] += 4;
assert.throws(() => verifyCamera(shots, frames, 10), /mismatch at frame 1/);
for (const invalid of [[], [full], [[0, 0, 0, 0], full], [[0, NaN, 0, 640], full],
  [[0, 0, 0, 640], [50, 0, 0, 640]], [shots[0], shots[0], full], [shots[0], full, shots[1], full]]) {
  assert.throws(() => cameraTrack(invalid, 300));
}
for (const end of [199, Infinity, NaN]) assert.throws(() => cameraTrack(shots, end), /clipEnd/);
const items = [{id: 'cover'}, {id: 'title'}];
const move = {ids: ['cover', 'title'], offsets: [[0, -400, 0], [150, -200, -70], [300, 0, 0]]};
const positions = objectTrack([move], items, 350);
assert.equal(positions.length, 12);
assert.deepEqual(positions.slice(0, 2).map(k => k.property), ['translateX', 'translateY']);
assert.deepEqual(positions.filter(k => k.time === 150).map(k => k.value), [-200, -70, -200, -70]);
assert.throws(() => objectTrack([move, move], items, 350), /repeated/);
assert.throws(() => objectTrack([move], items.slice(1), 350), /Unknown/);
assert.throws(() => objectTrack([move], items, 180), /increasing/);
assert.throws(() => objectTrack([{...move, offsets: move.offsets.slice(0, 2)}], items, 350), /End on/);
assert.throws(() => objectTrack([{...move, offsets: move.offsets.slice(1)}], items, 350), /starting/);
console.log('Camera and object track tests passed');
