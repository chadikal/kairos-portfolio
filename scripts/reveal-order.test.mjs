import assert from 'node:assert/strict';
import test from 'node:test';
import { orderReveals, revealRows } from '../src/lib/reveal-order.ts';

const item = (id, top, left) => ({
  id,
  bounds: { top, left, right: left + 100 },
});
const ids = (items, direction) =>
  orderReveals(items, direction).map(({ id }) => id);

test('uses rendered columns rather than input order in either direction', () => {
  const shuffled = [
    item('middle', 101, 200),
    item('last', 100, 400),
    item('first', 100, 0),
  ];
  assert.deepEqual(ids(shuffled, 'ltr'), ['first', 'middle', 'last']);
  assert.deepEqual(ids(shuffled, 'rtl'), ['last', 'middle', 'first']);
});

test('wrapped rows precede columns, including RTL two-column mobile layouts', () => {
  const shuffled = [
    item('bottom-left', 400, 0),
    item('top-left', 100, 0),
    item('bottom-right', 400, 200),
    item('top-right', 102, 200),
  ];
  assert.deepEqual(ids(shuffled, 'ltr'), [
    'top-left',
    'top-right',
    'bottom-left',
    'bottom-right',
  ]);
  assert.deepEqual(ids(shuffled, 'rtl'), [
    'top-right',
    'top-left',
    'bottom-right',
    'bottom-left',
  ]);
});

test('vertical stacks follow their actual top positions in both languages', () => {
  const shuffled = [
    item('bottom', 500, 0),
    item('top', 100, 0),
    item('middle', 300, 0),
  ];
  for (const direction of ['ltr', 'rtl'])
    assert.deepEqual(ids(shuffled, direction), ['top', 'middle', 'bottom']);
  assert.equal(shuffled[0].id, 'bottom', 'Does not mutate observer input');
  assert.deepEqual(ids([], 'rtl'), []);
});

test('keeps responsive rows separate so stagger restarts instead of cascading down a section', () => {
  const rows = revealRows(
    [
      item('fourth', 400, 0),
      item('second', 100, 0),
      item('third', 400, 200),
      item('first', 102, 200),
    ],
    'rtl',
  );
  assert.deepEqual(
    rows.map((row) => row.map((entry) => entry.id)),
    [
      ['first', 'second'],
      ['third', 'fourth'],
    ],
  );
});
