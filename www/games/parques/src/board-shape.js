// The shape of the boards, in board units with the star at the origin: every square, the jails and the table.
// Everything is described for the top arm and then turned to its own arm, anticlockwise, the way pawns move.
import { formatPoint } from './markup.js';

export const ORIGIN = { x: 0, y: 0 };
const TABLE_EDGE = 377;
const ROW_COUNT = 6;
const CORNER_SQUARE_COUNT = 4;
const EXIT_ROW = 2;
// How much of a corner square, from side to side, is wide enough for pawns.
const CORNER_ROOM = 0.72;

// By the name of the board.
const MEASURES = {
  four: {
    laneWidth: 78, armStart: 167, innerRadius: 50, laneSplit: 116, goalRadius: 64,
    jailDistance: 349, jailRadius: 104, jailPawnRadius: 25, cornerRadius: 96, wordSize: 23, viewWidth: 760, viewHeight: 760,
  },
  six: {
    laneWidth: 60, armStart: 201, innerRadius: 26, laneSplit: 137, goalRadius: 72,
    jailDistance: 329, jailRadius: 69, jailPawnRadius: 18, cornerRadius: 120, wordSize: 17.5, viewWidth: 846, viewHeight: 760,
  },
};

export const getMeasures = ({ name }) => MEASURES[name];
const getArmAngle = ({ armColors }) => 360 / armColors.length;

const convertToRadians = (degrees) => (degrees * Math.PI) / 180;
const mirrorPoint = ({ x, y }) => ({ x: -x, y });
const formatArc = ({ radius, direction }) => `A${radius} ${radius} 0 0 ${direction} `;

export function turnAnticlockwise({ x, y }, degrees) {
  const angle = convertToRadians(degrees);
  return { x: x * Math.cos(angle) + y * Math.sin(angle), y: y * Math.cos(angle) - x * Math.sin(angle) };
}

export function getPointOnCircle({ x, y }, radius, degrees) {
  const angle = convertToRadians(degrees);
  return { x: x + radius * Math.cos(angle), y: y + radius * Math.sin(angle) };
}

export function getViewBox(board) {
  const { viewWidth, viewHeight } = getMeasures(board);
  return [-viewWidth / 2, -viewHeight / 2, viewWidth, viewHeight].join(' ');
}

// arcs[index] curves the side that ends at that point. The room for pawns is `length` along `across`, and `depth` the other way.
function placeOnArm(board, arm, { points, arcs = {}, center, across, length, depth }) {
  const degrees = getArmAngle(board) * arm;
  const turned = points.map((point) => formatPoint(turnAnticlockwise(point, degrees)));
  const sides = turned.map((_, index) => {
    const end = (index + 1) % turned.length;
    return (arcs[end] ? formatArc(arcs[end]) : 'L') + turned[end];
  });
  return {
    path: `M${turned[0]}${sides.join('')}z`,
    center: turnAnticlockwise(center, degrees),
    across: turnAnticlockwise(across, degrees),
    outwardTurn: 180 - degrees,
    length, depth,
  };
}

const getStraightRoom = ({ laneWidth, armStart }) => ({ across: { x: 1, y: 0 }, length: laneWidth, depth: (TABLE_EDGE - armStart) / ROW_COUNT });

function describeArmSquare(measures, lane, row) {
  const { laneWidth, armStart } = measures;
  const room = getStraightRoom(measures);
  const left = (lane - 0.5) * laneWidth;
  const right = left + laneWidth;
  const inner = -(armStart + (row - 1) * room.depth);
  const outer = inner - room.depth;
  return {
    points: [{ x: left, y: inner }, { x: left, y: outer }, { x: right, y: outer }, { x: right, y: inner }],
    center: { x: (left + right) / 2, y: (inner + outer) / 2 },
    ...room,
  };
}

function getCorner(board) {
  const { laneWidth, innerRadius, armStart } = getMeasures(board);
  return {
    center: { x: -(laneWidth * 1.5 + innerRadius), y: -armStart },
    outerRadius: innerRadius + laneWidth,
    sweep: 180 - getArmAngle(board),
  };
}

function describeCornerSquare(board, index) {
  const { center, outerRadius, sweep } = getCorner(board);
  const { innerRadius, laneWidth } = getMeasures(board);
  const squareSweep = sweep / CORNER_SQUARE_COUNT;
  const from = squareSweep * index;
  const to = from + squareSweep;
  const middle = (from + to) / 2;
  const middleRadius = innerRadius + laneWidth / 2;
  const length = laneWidth * CORNER_ROOM;
  return {
    points: [
      getPointOnCircle(center, innerRadius, from), getPointOnCircle(center, outerRadius, from),
      getPointOnCircle(center, outerRadius, to), getPointOnCircle(center, innerRadius, to),
    ],
    arcs: { 2: { radius: outerRadius, direction: 1 }, 0: { radius: innerRadius, direction: 0 } },
    center: getPointOnCircle(center, middleRadius, middle),
    across: getPointOnCircle(ORIGIN, 1, middle),
    length,
    // The square narrows inwards: this is how wide it is where the innermost pawns stand.
    depth: 2 * (middleRadius - length / 4) * Math.tan(convertToRadians(squareSweep / 2)),
  };
}

// A square of the track, by the position the rules give it.
export function getTrackSquare(board, position) {
  const measures = getMeasures(board);
  const squaresPerArm = board.trackLength / board.armColors.length;
  const arm = Math.floor(position / squaresPerArm);
  const step = position % squaresPerArm;
  if (step < EXIT_ROW) return placeOnArm(board, arm, describeArmSquare(measures, -1, EXIT_ROW - step));
  const cornerIndex = step - EXIT_ROW;
  if (cornerIndex < CORNER_SQUARE_COUNT) return placeOnArm(board, arm, describeCornerSquare(board, cornerIndex));
  const armStep = cornerIndex - CORNER_SQUARE_COUNT + 1;
  if (armStep <= ROW_COUNT) return placeOnArm(board, arm + 1, describeArmSquare(measures, 1, armStep));
  if (armStep === ROW_COUNT + 1) return placeOnArm(board, arm + 1, describeArmSquare(measures, 0, ROW_COUNT));
  return placeOnArm(board, arm + 1, describeArmSquare(measures, -1, 2 * ROW_COUNT + 2 - armStep));
}

// The last two squares of a lane narrow between the curves, down to the star.
function describeLaneEnd(board, isLast) {
  const { center, outerRadius, sweep } = getCorner(board);
  const measures = getMeasures(board);
  const { armStart, laneSplit, laneWidth, goalRadius } = measures;
  const curve = { radius: outerRadius, direction: 1 };
  const shared = { arcs: { 2: curve, 0: curve }, ...getStraightRoom(measures) };
  const split = { x: center.x + Math.sqrt(outerRadius ** 2 - (armStart - laneSplit) ** 2), y: -laneSplit };
  if (!isLast) {
    const top = { x: -laneWidth / 2, y: -armStart };
    return { ...shared, points: [mirrorPoint(top), top, split, mirrorPoint(split)], center: { x: 0, y: -(armStart + laneSplit) / 2 } };
  }
  const tip = getPointOnCircle(center, outerRadius, sweep / 2);
  return {
    ...shared,
    points: [mirrorPoint(split), split, tip, ORIGIN, mirrorPoint(tip)],
    center: { x: 0, y: -(laneSplit + goalRadius) / 2 },
  };
}

export const countLaneSquares = ({ starProgress, lastTrackProgress }) => starProgress - lastTrackProgress - 1;

// A colour's own lane: 1 is next to the safe square at the tip, the last one touches the star.
export function getLaneSquare(board, color, step) {
  const shape = step < ROW_COUNT
    ? describeArmSquare(getMeasures(board), 0, ROW_COUNT - step)
    : describeLaneEnd(board, step === countLaneSquares(board));
  return placeOnArm(board, board.armColors.indexOf(color), shape);
}

// The room for pawns inside the circle of the star.
export function getGoalSquare(board) {
  const side = getMeasures(board).goalRadius * Math.SQRT2;
  return { center: ORIGIN, across: { x: 1, y: 0 }, length: side, depth: side };
}

export function getJailCenter(board, color) {
  const arm = board.armColors.indexOf(color);
  return turnAnticlockwise({ x: 0, y: -getMeasures(board).jailDistance }, getArmAngle(board) * (arm + 0.5));
}

// The slice of the table where the jail of a colour is, longer than the table.
export function getJailGroundPath(board, color) {
  const arm = board.armColors.indexOf(color);
  const farCorners = [arm, arm + 0.5, arm + 1].map((turn) => formatPoint(turnAnticlockwise({ x: 0, y: -900 }, getArmAngle(board) * turn)));
  return `M0 0L${farCorners.join('L')}z`;
}

export function getTablePath(board) {
  const { cornerRadius } = getMeasures(board);
  const reach = (TABLE_EDGE - cornerRadius) * Math.tan(convertToRadians(getArmAngle(board) / 2));
  const corner = formatArc({ radius: cornerRadius, direction: 0 });
  const sides = board.armColors.map((_, arm) => (
    [reach, -reach].map((x) => formatPoint(turnAnticlockwise({ x, y: -TABLE_EDGE }, getArmAngle(board) * arm))).join('L')));
  return `M${sides.join(corner)}${corner}${formatPoint({ x: reach, y: -TABLE_EDGE })}z`;
}
