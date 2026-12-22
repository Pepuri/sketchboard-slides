import assert from 'node:assert/strict';
import { lettering, pageMode } from '../.agents/skills/sketchboard-slides/scripts/lettering.mjs';

for (const textRole of ['title','section','body','step','ui','product','number','caption','table','source']) {
  assert.equal(lettering('hybrid', { textRole }).style, 'formal');
}
for (const textRole of ['diagram','action','question','annotation','definition']) {
  assert.equal(lettering('hybrid', { textRole }).style, 'sketch');
}
assert.equal(lettering('hybrid').family, 'Arial, Malgun Gothic');
assert.equal(lettering('hybrid', {textRole:'code'}).family, 'Consolas, Malgun Gothic');
assert.equal(lettering('hybrid', {textRole:'diagram', lettering:'formal'}).scale, 1);
assert.equal(lettering('hybrid', {textRole:'body', lettering:'sketch'}).scale, 1.17);
assert.equal(lettering('formal', {textRole:'question'}).style, 'formal');
assert.equal(lettering('sketch', {textRole:'title'}).style, 'sketch');
for (const mode of ['formal','sketch','hybrid']) assert.equal(pageMode('hybrid',mode),mode);
assert.throws(() => pageMode('hybrid','unknown'));
assert.throws(() => pageMode('invalid'));
assert.throws(() => pageMode('sketch','formal'));
assert.throws(() => lettering('hybrid',{textRole:'misprint'}));
assert.throws(() => lettering('hybrid',{lettering:'wrong'}));
console.log('All three modes, label roles, overrides and invalid input checks passed.');
