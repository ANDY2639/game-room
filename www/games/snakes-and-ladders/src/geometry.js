import { cellAt } from './rules.js';

// Whoever has not thrown waits beside their name: the pawn stays out of sight, ready to enter at cell 1.
const WAITING_SPOT = { x: -60, y: 958 };
const PAWN_OFFSET = 8;
export const SPINE_PARTS = 60;

export function centerOf(cell) {
  const { col, row } = cellAt(cell);
  return { x: col * 100 + 50, y: (9 - row) * 100 + 50 };
}

export function landingSpot(cell) {
  const { x, y } = centerOf(cell);
  return { x, y: y + PAWN_OFFSET };
}

// Spreads the pawns that share a cell: one in the middle, two side by side, more in two rows.
export function spotInCell(index, total) {
  if (total === 1) return { dx: 0, dy: PAWN_OFFSET, scale: 1 };
  if (total === 2) return { dx: index ? 22 : -22, dy: PAWN_OFFSET, scale: 1 };
  const perRow = Math.ceil(total / 2);
  const gap = perRow === 2 ? 44 : 32;
  return { dx: (index % perRow - (perRow - 1) / 2) * gap, dy: index < perRow ? -14 : 28, scale: perRow === 2 ? 0.8 : 0.66 };
}

export function restingSpot(players, index) {
  const { pos } = players[index];
  if (pos === 0) return WAITING_SPOT;
  const cellmates = [...players.keys()].filter((other) => players[other].pos === pos);
  const { x, y } = centerOf(pos);
  const { dx, dy, scale } = spotInCell(cellmates.indexOf(index), cellmates.length);
  return { x: x + dx, y: y + dy, scale };
}

// The curve a snake is drawn along, and that a pawn follows when it slides down.
export function snakeSpine(from, to) {
  const head = centerOf(from);
  const tail = centerOf(to);
  const dx = tail.x - head.x;
  const dy = tail.y - head.y;
  const length = Math.hypot(dx, dy);
  const waves = Math.max(2, Math.round(length / 130));
  return Array.from({ length: SPINE_PARTS + 1 }, (_, index) => {
    const progress = index / SPINE_PARTS;
    const sway = Math.sin(progress * Math.PI * waves) * 24;
    return { x: head.x + dx * progress - dy / length * sway, y: head.y + dy * progress + dx / length * sway };
  });
}
