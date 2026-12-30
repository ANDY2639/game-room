// Where the pawns are and how they move, in board units with the star at the origin.
import { getBoard, getTrackPosition, JAIL } from './board.js';
import { getGoalSquare, getJailCenter, getLaneSquare, getMeasures, getTrackSquare } from './board-shape.js';
import { formatPoint } from './markup.js';

export const PAWN_RADIUS = 14;
const HOP_HEIGHT = 14;
const BOUNCE_HEIGHT = 34;
const LEAP_HEIGHT = 205;
const RETURN_HEIGHT = 36;
const SWAP_HEIGHT = 45;
// A leap does not rise above this, so that the pawn, bigger in the air, stays in view.
const HIGHEST_LEAP = -340;
// Where each bounce to jail lands, along the way.
const BOUNCE_STOPS = [0, 0.45, 0.8, 1];

const JAIL_LAYOUTS = {
  1: [[0, 0]],
  2: [[-1, 0], [1, 0]],
  3: [[-1, -0.85], [1, -0.85], [0, 0.95]],
  4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
};

function getSquare(board, color, progress) {
  if (progress === board.starProgress) return getGoalSquare(board);
  const laneStep = progress - board.lastTrackProgress;
  return laneStep > 0 ? getLaneSquare(board, color, laneStep) : getTrackSquare(board, getTrackPosition(board, color, progress));
}

export const getCenter = (board, color, progress) => getSquare(board, color, progress).center;

export function listJailPlaces(board, color, count) {
  const { x, y } = getJailCenter(board, color);
  const { jailPawnRadius: radius } = getMeasures(board);
  const spread = radius * 1.2;
  return JAIL_LAYOUTS[count].map(([across, down]) => ({ x: x + across * spread, y: y + down * spread, radius }));
}

// The rows that let the pawns be as big as possible.
function findRoomiestGrid({ length, depth }, count) {
  const grids = Array.from({ length: count }, (_, index) => {
    const rowCount = index + 1;
    const columnCount = Math.ceil(count / rowCount);
    return { rowCount, columnCount, radius: Math.min(PAWN_RADIUS, length / (2 * columnCount), depth / (2 * rowCount)) };
  });
  return grids.reduce((best, grid) => (grid.radius > best.radius ? grid : best));
}

function spreadOnSquare(square, count) {
  const { center, across } = square;
  // A pawn alone keeps its size even where it touches the lines.
  if (count === 1) return [{ ...center, radius: PAWN_RADIUS }];
  const { rowCount, columnCount, radius } = findRoomiestGrid(square, count);
  return Array.from({ length: count }, (_, index) => {
    const row = Math.floor(index / columnCount);
    const pawnsInRow = Math.min(columnCount, count - row * columnCount);
    const along = ((index % columnCount) - (pawnsInRow - 1) / 2) * 2 * radius;
    const down = (row - (rowCount - 1) / 2) * 2 * radius;
    return { x: center.x + across.x * along - across.y * down, y: center.y + across.y * along + across.x * down, radius };
  });
}

// Pawns with the same key stand together.
function getSquareKey(board, color, progress) {
  if (progress === board.starProgress) return 'star';
  return getTrackPosition(board, color, progress) ?? `${color} ${progress}`;
}

// The place and the size of every pawn of a match, as places[player][pawn].
export function placePawns(players) {
  const board = getBoard(players.length);
  const keys = players.map(({ color, pawns }) => pawns.map(({ progress }) => getSquareKey(board, color, progress)));
  const together = keys.flat();
  let pawnsBefore = 0;
  return players.map(({ color, pawns }, player) => pawns.map(({ progress }, pawn) => {
    const key = keys[player][pawn];
    const index = together.slice(0, pawnsBefore).filter((other) => other === key).length;
    pawnsBefore += 1;
    const count = together.filter((other) => other === key).length;
    const places = progress === JAIL ? listJailPlaces(board, color, count) : spreadOnSquare(getSquare(board, color, progress), count);
    return places[index];
  }));
}

const mixPoints = (from, to, ratio) => ({ x: from.x + (to.x - from.x) * ratio, y: from.y + (to.y - from.y) * ratio });

// A jump is a curve with one control point, twice as high as the pawn gets.
function createJump(start, end, height) {
  const middle = mixPoints(start, end, 0.5);
  return { start, control: { x: middle.x, y: middle.y - 2 * height }, end };
}

const chainJumps = (stops, height) => stops.slice(1).map((stop, index) => createJump(stops[index], stop, height));

// Hops from where the pawn is through the squares of a move, forwards or backwards.
export const traceWalk = (board, color, start, steps) => chainJumps([start, ...steps.map((progress) => getCenter(board, color, progress))], HOP_HEIGHT);

export function traceLeap(start, end) {
  const { control } = createJump(start, end, LEAP_HEIGHT);
  const ceiling = Math.min(HIGHEST_LEAP, start.y, end.y);
  // With this control the curve just touches the ceiling.
  const highestControl = ceiling - Math.sqrt((start.y - ceiling) * (end.y - ceiling));
  return { start, control: { ...control, y: Math.max(control.y, highestControl) }, end };
}

// Back to the exit, close to the ground.
export const traceReturn = (start, end) => createJump(start, end, RETURN_HEIGHT);

// One pawn goes over and the other one under, so that they do not meet.
export const traceSwap = (place, rivalPlace) => [createJump(place, rivalPlace, SWAP_HEIGHT), createJump(rivalPlace, place, -SWAP_HEIGHT)];

export const traceJailBounces = (start, jailPlace) => chainJumps(BOUNCE_STOPS.map((ratio) => mixPoints(start, jailPlace, ratio)), BOUNCE_HEIGHT);

// Where the pawn is during a jump: 0 at the start, 1 at the end.
export const getPointOnJump = ({ start, control, end }, ratio) => mixPoints(mixPoints(start, control, ratio), mixPoints(control, end, ratio), ratio);

// Where whatever flies along a jump points, in degrees from straight up.
export function getAngleOnJump({ start, control, end }, ratio) {
  const [from, to] = [mixPoints(start, control, ratio), mixPoints(control, end, ratio)];
  return (Math.atan2(to.x - from.x, from.y - to.y) * 180) / Math.PI;
}

export function describeJumps(jumps) {
  return `M${formatPoint(jumps[0].start)}${jumps.map(({ control, end }) => `Q${formatPoint(control)} ${formatPoint(end)}`).join('')}`;
}
