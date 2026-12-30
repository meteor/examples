export const levels = {
  Easy: { columns: 12, rows: 9, rocks: 15 },
  Medium: { columns: 15, rows: 11, rocks: 30 },
  Hard: { columns: 18, rows: 13, rocks: 51 },
};

// Only cells are sent to co-op players. The rock locations stay on the server.
export const hidden = 'hidden';
export const flag = 'flag';

function neighbors(index, { columns, rows }) {
  const x = index % columns;
  const y = Math.floor(index / columns);
  const result = [];
  for (let j = Math.max(0, y - 1); j <= Math.min(rows - 1, y + 1); j++) {
    for (let i = Math.max(0, x - 1); i <= Math.min(columns - 1, x + 1); i++) {
      if (j !== y || i !== x) result.push(j * columns + i);
    }
  }
  return result;
}

function uncover(game, index) {
  const { cells, rocks } = game;
  const pending = [index];
  while (pending.length) {
    const tile = pending.pop();
    if (cells[tile] !== hidden) continue;
    if (rocks.includes(tile)) {
      game.status = 'lost';
      cells[tile] = 'impact';
      for (const [i, cell] of cells.entries()) {
        if (cell === flag && !rocks.includes(i)) cells[i] = 'miss';
        if (cell === hidden && rocks.includes(i)) cells[i] = 'rock';
      }
      return;
    }
    const around = neighbors(tile, levels[game.level]);
    const count = around.filter(i => rocks.includes(i)).length;
    cells[tile] = count;
    if (count === 0) pending.push(...around);
  }
  if (cells.every((cell, i) => typeof cell === 'number' || rocks.includes(i))) {
    game.status = 'won';
    for (const i of rocks) cells[i] = flag;
  }
}

export function newField(level = 'Easy') {
  const { columns, rows, rocks } = levels[level];
  const center = Math.floor(rows / 2) * columns + Math.floor(columns / 2);
  const landing = [center, ...neighbors(center, levels[level])];
  // Open a useful patch of clues without clearing most of the field for free.
  for (let attempt = 0; ; attempt++) {
    const cells = Array(columns * rows).fill(hidden);
    const pool = cells.map((_, i) => i).filter(i => !landing.includes(i));
    const locations = [];
    while (locations.length < rocks) {
      locations.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    }
    const game = {
      level, cells, rocks: locations, status: 'ready', scan: true,
      started: null, finished: null,
    };
    uncover(game, center);
    const open = cells.filter(cell => cell !== hidden).length;
    if (game.status === 'ready' && (attempt >= 16 || (open >= 20 && open <= cells.length * 0.42))) {
      return game;
    }
  }
}

export function move(field, action, index, now = Date.now()) {
  if (field.finished !== null) return field;
  const cells = [...field.cells];
  const game = { ...field, cells, started: field.started ?? now, status: 'playing' };
  const cell = cells[index];
  if (action === 'scan') {
    if (!game.scan) return field;
    const safe = cells.findIndex((value, i) => value === hidden && !game.rocks.includes(i));
    if (safe < 0) return field;
    game.scan = false;
    uncover(game, safe);
  } else if (action === 'flag') {
    if (cell === flag) cells[index] = hidden;
    else if (cell === hidden && cells.filter(c => c === flag).length < game.rocks.length) {
      cells[index] = flag;
    } else return field;
  } else if (action === 'reveal' && cell === hidden) {
    uncover(game, index);
  } else if (action === 'reveal' && cell > 0) {
    // Chord: open the remaining neighbors of a fully marked clue.
    const around = neighbors(index, levels[game.level]);
    if (around.filter(i => cells[i] === flag).length !== cell || !around.some(i => cells[i] === hidden)) {
      return field;
    }
    for (const i of around) {
      uncover(game, i);
      if (game.status !== 'playing') break;
    }
  } else return field;
  if (game.status !== 'playing') game.finished = now;
  return game;
}
