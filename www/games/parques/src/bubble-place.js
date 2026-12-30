// Where the bubble of a pawn goes, in board units with the star at the origin.

// From the middle of the pawn to the bubble.
const DISTANCE = 40;
// The tail stays away from the round ends of the bubble.
const TAIL_MARGIN = 30;
// In order of preference.
const SIDES = ['left', 'right', 'top', 'bottom'];

const clamp = (value, reach) => Math.min(Math.max(value, -reach), reach);

function createPlace(side, pawn, size, reach) {
  if (side === 'left' || side === 'right') {
    const y = clamp(pawn.y, reach.y);
    const shift = DISTANCE + size.width / 2;
    return { side, x: pawn.x + (side === 'left' ? -shift : shift), y, tail: clamp(pawn.y - y, Math.max(0, size.height / 2 - TAIL_MARGIN)) };
  }
  const x = clamp(pawn.x, reach.x);
  const shift = DISTANCE + size.height / 2;
  return { side, x, y: pawn.y + (side === 'top' ? -shift : shift), tail: clamp(pawn.x - x, Math.max(0, size.width / 2 - TAIL_MARGIN)) };
}

// On the side that hides the fewest of the other pawns that can be chosen. The tail says how far from the middle
// of that side the pawn is.
export function placeBubble({ pawn, size, table, others }) {
  const reach = { x: (table.width - size.width) / 2, y: (table.height - size.height) / 2 };
  const isInside = ({ x, y }) => Math.abs(x) <= reach.x && Math.abs(y) <= reach.y;
  const countHidden = (place) => others.filter(({ x, y }) => Math.abs(x - place.x) < size.width / 2 && Math.abs(y - place.y) < size.height / 2).length;
  return SIDES.map((side) => createPlace(side, pawn, size, reach))
    .filter(isInside)
    .reduce((best, place) => (countHidden(place) < countHidden(best) ? place : best));
}
