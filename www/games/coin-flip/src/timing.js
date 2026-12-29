// The approved flip: up and down, then two small bounces.
export const FLIGHT_MS = 1350;
export const TOTAL_MS = 2000;
// Several coins leave, and land, one just after the other.
export const STAGGER_MS = 90;

const RESULT_MS = TOTAL_MS - 150;
const STILL_RESULT_MS = 200;

export const findResultTime = (coinCount, isStill) => (isStill ? STILL_RESULT_MS : RESULT_MS + (coinCount - 1) * STAGGER_MS);
