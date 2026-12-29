import { countSides } from './coins.js';

const NAMES = { heads: 'cara', tails: 'sello' };

function countInWords(side, count) {
  return `${count} ${NAMES[side]}${count === 1 ? '' : 's'}`;
}

export function describeSides(sides) {
  if (sides.length === 1) return NAMES[sides[0]];
  return Object.entries(countSides(sides))
    .filter(([, count]) => count > 0)
    .map(([side, count]) => countInWords(side, count))
    .join(' y ');
}

export const announceSides = (sides) => (sides.length === 1 ? `Salió ${describeSides(sides)}` : describeSides(sides));

export function exclaimSides(sides) {
  const description = describeSides(sides);
  return `¡${description[0].toUpperCase()}${description.slice(1)}!`;
}
