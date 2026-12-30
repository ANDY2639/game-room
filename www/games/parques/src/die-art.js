// The face of a die, without dots before it is thrown.
import { CREAM, GOLD, INK, ROSE } from './palette.js';

const [NEAR, MIDDLE, FAR] = [23, 45, 67];
const DOTS = {
  1: [[MIDDLE, MIDDLE]],
  2: [[NEAR, NEAR], [FAR, FAR]],
  3: [[NEAR, NEAR], [MIDDLE, MIDDLE], [FAR, FAR]],
  4: [[NEAR, NEAR], [FAR, NEAR], [NEAR, FAR], [FAR, FAR]],
  5: [[NEAR, NEAR], [FAR, NEAR], [MIDDLE, MIDDLE], [NEAR, FAR], [FAR, FAR]],
  6: [[NEAR, 20], [FAR, 20], [NEAR, MIDDLE], [FAR, MIDDLE], [NEAR, 70], [FAR, 70]],
};

const GROUNDS = { golden: GOLD, bad: ROSE };

// kind is the one of a golden or a bad die.
export function drawDie(value, kind) {
  const dots = (DOTS[value] ?? []).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9"/>`).join('');
  return `<svg viewBox="0 0 90 90" aria-hidden="true"><rect width="90" height="90" rx="18" fill="${GROUNDS[kind] ?? CREAM}"/><g fill="${INK}">${dots}</g></svg>`;
}
