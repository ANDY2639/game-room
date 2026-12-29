// Each pose says how the pawn looks at one moment: part is the progress along the current stretch,
// stretch is which one it is, and total the progress of the whole move.
export const hop = (height) => (part) => {
  const sy = 1 - 0.2 * Math.cos(2 * Math.PI * part);
  return { lift: height * Math.sin(Math.PI * part), sx: 2 - sy, sy, turn: 0 };
};
export const climb = (part, stretch) => ({ ...hop(16)(part), turn: (stretch % 2 ? 11 : -11) * Math.sin(Math.PI * part) });
export const slide = (part, stretch, total) => ({ lift: 0, sx: 1, sy: 1, turn: 30 * Math.sin(total * Math.PI * 9) });
// Trampoline: a single high jump with a somersault.
export const leap = (height) => (part) => ({ ...hop(height)(part), turn: 360 * part });
// Debuff: thrown backwards, spinning twice.
export const blast = (height) => (part) => ({ ...hop(height)(part), turn: -720 * part });

const RUNG_GAP = 38;
const RUNG_MS = 300;

export const rungCount = (from, to) => Math.round(Math.hypot(to.x - from.x, to.y - from.y) / RUNG_GAP);
export const climbMs = (from, to) => rungCount(from, to) * RUNG_MS;

export function climbPath(from, to) {
  const rungs = rungCount(from, to);
  return Array.from({ length: rungs }, (_, index) => {
    const progress = (index + 1) / rungs;
    return { x: from.x + (to.x - from.x) * progress, y: from.y + (to.y - from.y) * progress };
  });
}

// Without effects there is no journey: only the last cell counts.
export const visibleSteps = (steps, hasEffects) => (hasEffects ? steps : steps.slice(-1));
