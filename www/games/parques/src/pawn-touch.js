// Which pawn a finger means. Each one answers to every point that is nearer to it than to the others, so the area
// around a small pawn is as large as its neighbours allow.
export function findTouchedPawn(point, places, reach) {
  const measure = ({ x, y }) => Math.hypot(x - point.x, y - point.y);
  const near = places.filter((place) => measure(place) <= reach);
  if (!near.length) return null;
  return near.reduce((best, place) => (measure(place) < measure(best) ? place : best)).pawn;
}
