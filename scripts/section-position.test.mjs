import assert from 'node:assert/strict';
import test from 'node:test';
import {
  relativeProgress,
  restoredScroll,
  parsePosition,
} from '../src/lib/section-position.ts';

test('restores relative section progress across different locale and header heights', () => {
  const progress = relativeProgress(800, 500, 846, 104);
  assert.equal(progress, 0.3);
  assert.equal(restoredScroll(1000, 800, progress, 88, 4000), 1152);
});
test('positions are clamped to document and section bounds', () => {
  assert.equal(relativeProgress(0, 0, 100, 88), 0);
  assert.equal(relativeProgress(1000, 500, 100, 88), 0);
  assert.equal(relativeProgress(0, 500, 1000, 88), 1);
  assert.equal(restoredScroll(0, 500, 0, 104, 4000), 0);
  assert.equal(restoredScroll(3500, 800, 0.8, 88, 3600), 3600);
});
test('only fresh, valid restoration state for the destination is accepted', () => {
  const state = {
    sectionId: 'faq',
    progress: 0.4,
    faqIndex: 2,
    destination: '/ar',
    createdAt: 1000,
  };
  assert.deepEqual(parsePosition(JSON.stringify(state), '/ar', 2000), state);
  assert.equal(parsePosition(JSON.stringify(state), '/', 2000), null);
  assert.equal(parsePosition(JSON.stringify(state), '/ar', 40000), null);
  for (const patch of [
    { progress: -1 },
    { progress: 2 },
    { progress: null },
    { faqIndex: -1 },
    { sectionId: '<script>' },
  ])
    assert.equal(
      parsePosition(JSON.stringify({ ...state, ...patch }), '/ar', 2000),
      null,
    );
  assert.equal(parsePosition('invalid json', '/ar', 2000), null);
});
