import { cellAt } from './rules.js';

// rows: how many rows each one spans (snakes, three or more). guardian: the snake at 99, always a long one. nearGoal: how many snakes wait in the last two rows.
export const LEVELS = {
  easy: { label: 'Fácil', ladders: { count: 8, rows: [2, 5] }, snakes: { count: 4, rows: [3, 4] }, guardian: { rows: [5, 6] }, nearGoal: 1 },
  normal: { label: 'Normal', ladders: { count: 7, rows: [2, 4] }, snakes: { count: 6, rows: [3, 5] }, guardian: { rows: [5, 6] }, nearGoal: 2 },
  hard: { label: 'Difícil', ladders: { count: 6, rows: [2, 4] }, snakes: { count: 7, rows: [3, 6] }, guardian: { rows: [5, 7] }, nearGoal: 2 },
};
// The snake of this cell never leaves: only how far down it goes changes.
export const GUARDIAN = 99;
// The special buff arrives here, so no ladder or snake takes it.
export const ROCKET_TARGET = 91;

const MAX_SIDE_STEP = 4;
const CLEARANCES = [0.8, 0.6, 0.4, 0.2, 0];
const TRIES_PER_JUMP = 250;

// Repeatable chance: the same seed always gives the same series (mulberry32).
export function randomFrom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

function distanceToSegment(point, [start, end]) {
  const dx = end.col - start.col;
  const dy = end.row - start.row;
  const along = ((point.col - start.col) * dx + (point.row - start.row) * dy) / (dx * dx + dy * dy);
  const nearest = Math.max(0, Math.min(1, along));
  return Math.hypot(point.col - start.col - nearest * dx, point.row - start.row - nearest * dy);
}

function areCrossed([a, b], [c, d]) {
  const side = (p, q, r) => Math.sign((q.col - p.col) * (r.row - p.row) - (q.row - p.row) * (r.col - p.col));
  return side(a, b, c) !== side(a, b, d) && side(c, d, a) !== side(c, d, b);
}

function gapBetween(one, other) {
  if (areCrossed(one, other)) return 0;
  return Math.min(
    ...one.map((point) => distanceToSegment(point, other)),
    ...other.map((point) => distanceToSegment(point, one)),
  );
}

// Three snake heads in a row would leave no way through.
const isCrowded = (heads, head) => [[-2, -1], [-1, 1], [1, 2]].some((near) => near.every((step) => heads.has(head + step)));

export function generateBoard(levelId, seed, occupied = []) {
  const level = LEVELS[levelId];
  const random = randomFrom(seed);
  const between = (min, max) => min + Math.floor(random() * (max - min + 1));
  const jumps = {};
  const heads = new Set();
  const used = new Set([...occupied, ROCKET_TARGET]);
  const segments = [];

  function place(kind, [lowest, highest], rowRange, clearance) {
    const high = between(lowest, highest);
    const top = cellAt(high);
    const rows = between(...rowRange);
    const row = top.row - rows;
    const side = between(-MAX_SIDE_STEP, MAX_SIDE_STEP);
    const col = top.col + side;
    if (row < 0 || col < 0 || col > 9) return false;
    const isTooSteep = Math.abs(side) < Math.max(1, rows / 2);
    if (kind === 'ladders' && isTooSteep) return false;
    const low = row * 10 + (row % 2 ? 9 - col : col) + 1;
    const segment = [top, { col, row }];
    if (low === 1 || used.has(high) || used.has(low)) return false;
    if (kind === 'snakes' && isCrowded(heads, high)) return false;
    if (segments.some((other) => gapBetween(segment, other) < clearance)) return false;
    used.add(high).add(low);
    segments.push(segment);
    if (kind === 'snakes') {
      heads.add(high);
      jumps[high] = low;
    } else {
      jumps[low] = high;
    }
    return true;
  }

  // Looks for a clear place first and, if there is none, accepts them closer together.
  function placeSomewhere(kind, range, rowRange = level[kind].rows) {
    for (const clearance of CLEARANCES) {
      for (let attempt = 0; attempt < TRIES_PER_JUMP; attempt += 1) {
        if (place(kind, range, rowRange, clearance)) return;
      }
    }
    throw new Error('The board did not fit');
  }

  used.delete(GUARDIAN);
  placeSomewhere('snakes', [GUARDIAN, GUARDIAN], level.guardian.rows);
  for (let index = 1; index < level.snakes.count; index += 1) {
    placeSomewhere('snakes', [index < level.nearGoal ? 81 : 11, GUARDIAN - 1]);
  }
  for (let index = 0; index < level.ladders.count; index += 1) placeSomewhere('ladders', [11, GUARDIAN - 1]);
  return jumps;
}
