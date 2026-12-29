export const COIN_COUNTS = [1, 2, 3];
export const LATEST_LIMIT = 8;
export const NO_THROWS = { totals: { heads: 0, tails: 0 }, latest: [] };

export const isSide = (side) => side === 'heads' || side === 'tails';

export const flipCoins = (coinCount, random) => Array.from({ length: coinCount }, () => (random() < 0.5 ? 'heads' : 'tails'));

export const resizeCoins = (sides, coinCount) => Array.from({ length: coinCount }, (_, index) => sides[index] ?? 'heads');

export function countSides(sides) {
  const heads = sides.filter((side) => side === 'heads').length;
  return { heads, tails: sides.length - heads };
}

export function addThrow({ totals, latest }, sides) {
  const { heads, tails } = countSides(sides);
  return {
    totals: { heads: totals.heads + heads, tails: totals.tails + tails },
    latest: [sides, ...latest].slice(0, LATEST_LIMIT),
  };
}
