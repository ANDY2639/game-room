// The approved rhythm.
export const COUNTDOWN = [3, 2, 1];
export const COUNTDOWN_LEAD_MS = 500;
export const COUNTDOWN_STEP_MS = 800;
export const NEXT_NUMBER_MS = 450;
// Time to see the result before a new touch can start over.
export const REST_MS = 1200;

const FASTEST_JUMP_MS = 80;
const SLOWDOWN_MS = 330;
const SUSPENSE_MS = 250;

// Each jump waits longer than the one before.
export function findJumpTimes(jumpCount) {
  const starts = [];
  let elapsed = 0;
  for (let index = 0; index < jumpCount; index += 1) {
    starts.push(elapsed);
    elapsed += FASTEST_JUMP_MS + SLOWDOWN_MS * (index / jumpCount) ** 2.4;
  }
  return { starts, end: elapsed + SUSPENSE_MS };
}
