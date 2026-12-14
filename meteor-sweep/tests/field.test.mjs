import assert from 'node:assert/strict';
import test from 'node:test';
import { flag, hidden, levels, move, newField } from '../imports/game/field.mjs';

for (const [level, { columns, rows, rocks }] of Object.entries(levels)) {
  test(`${level}: landing, clue counts, and a complete safe sweep`, () => {
    let field = newField(level);
    assert.equal(field.started, null);
    assert.equal(field.cells.length, rows * columns);
    assert.equal(new Set(field.rocks).size, rocks);
    assert.equal(field.cells[Math.floor(rows / 2) * columns + Math.floor(columns / 2)], 0);
    for (const [index, cell] of field.cells.entries()) {
      if (cell === hidden && !field.rocks.includes(index) && field.cells[index] === hidden) {
        field = move(field, 'reveal', index, 2000 + index);
      }
    }
    assert.equal(field.status, 'won');
    assert.ok(field.finished >= field.started);
    for (const [index, cell] of field.cells.entries()) {
      if (field.rocks.includes(index)) {
        assert.equal(cell, flag);
      } else {
        const adjacent = field.rocks.filter(i =>
          Math.abs(i % columns - index % columns) <= 1 &&
          Math.abs(Math.floor(i / columns) - Math.floor(index / columns)) <= 1);
        assert.equal(cell, adjacent.length);
      }
    }
    assert.equal(move(field, 'flag', field.rocks[0]), field);
  });
}

test('a scan skips marked tiles, is safe and can only be used once', () => {
  const field = newField();
  const index = field.rocks[0];
  const marked = move(field, 'flag', index, 1000);
  assert.equal(field.cells[index], hidden);
  assert.equal(marked.cells[index], flag);
  assert.equal(move(marked, 'reveal', index), marked);
  const scanned = move(marked, 'scan', 0, 3000);
  assert.ok(scanned.cells.some((v, i) => typeof v === 'number' && marked.cells[i] === hidden));
  assert.equal(scanned.started, 1000);
  assert.equal(scanned.scan, false);
  assert.equal(move(scanned, 'scan'), scanned);
  assert.notEqual(scanned.status, 'lost');
});

test('clicking a clue requires the matching number of flags and can expose a mistake', () => {
  // The top left corner touches exactly three cells on an Easy field.
  const field = { ...newField(), cells: Array(108).fill(hidden), rocks: [1, 107] };
  field.cells[0] = 1;
  assert.equal(move(field, 'reveal', 0), field);
  const correct = move(move(field, 'flag', 1), 'reveal', 0);
  assert.equal(correct.cells[12], 1);
  assert.equal(correct.cells[13], 1);
  const wrong = move(move(field, 'flag', 12), 'reveal', 0);
  assert.equal(wrong.status, 'lost');
  assert.equal(wrong.cells[1], 'impact');
  assert.equal(wrong.cells[12], 'miss');
  assert.equal(wrong.cells[107], 'rock');
  assert.equal(move(wrong, 'scan'), wrong);
});
