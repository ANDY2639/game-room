import { randomFrom, ROCKET_TARGET } from './boards.js';
import { DEBUFFS, GOAL } from './rules.js';

// Ten buffs and fifteen debuffs, however many play. The special ones go first, to set their target apart.
const HIDDEN = ['rocket', 'reset', 'sleep', 'bubble', 'bubble', ...Array(7).fill('bonus'), ...Array(13).fill('back')];
export const EFFECT_NAMES = {
  bonus: 'Avanzar', rocket: 'Supercohete', bubble: 'Burbuja',
  back: 'Retroceder', sleep: 'A dormir', reset: 'Megatrampa',
};
const STILL_TYPES = ['sleep', 'bubble'];
// The special ones always lead to the same cell; between says where they can hide.
const SPECIALS = {
  rocket: { to: ROCKET_TARGET, between: [5, 70] },
  reset: { to: 1, between: [30, 98] },
};
// How many cells the others move, by level.
export const TRAP_RANGES = {
  easy: { bonus: [4, 15], back: [2, 8] },
  normal: { bonus: [3, 12], back: [3, 12] },
  hard: { bonus: [2, 10], back: [6, 18] },
};

export const isGood = (type) => !DEBUFFS.includes(type);
export const isSpecial = (type) => type in SPECIALS;
export const movesPawn = (type) => !STILL_TYPES.includes(type);

function targetsFrom(cell, type, level) {
  if (!movesPawn(type)) return [cell];
  if (isSpecial(type)) {
    const { to, between: [first, last] } = SPECIALS[type];
    return cell >= first && cell <= last ? [to] : [];
  }
  const [min, max] = TRAP_RANGES[level][type];
  const direction = type === 'bonus' ? 1 : -1;
  return Array.from({ length: max - min + 1 }, (_, index) => cell + direction * (min + index));
}

// It can lead to a ladder or a snake, which apply afterwards, but not to another trap.
function hideTrap(traps, type, { jumps, level, random }) {
  const taken = new Set([
    ...Object.entries(jumps).flatMap(([from, to]) => [Number(from), to]),
    ...Object.entries(traps).flatMap(([cell, { to }]) => [Number(cell), to]),
  ]);
  const options = [];
  for (let cell = 2; cell < GOAL; cell += 1) {
    if (taken.has(cell)) continue;
    for (const to of targetsFrom(cell, type, level)) {
      if (to >= 1 && to < GOAL && !(to in traps)) options.push([cell, to]);
    }
  }
  const [cell, to] = options[Math.floor(random() * options.length)];
  return { ...traps, [cell]: { type, to } };
}

// They hide at the start and stay put the whole match: they only go away once used.
export function generateTraps(jumps, seed, level, disabled = []) {
  const random = randomFrom(seed);
  return HIDDEN
    .filter((type) => !disabled.includes(type))
    .reduce((traps, type) => hideTrap(traps, type, { jumps, level, random }), {});
}
