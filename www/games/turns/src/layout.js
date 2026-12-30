// Distance between the winner's finger and the words, in markers.
const LABEL_REACH = 1.3;
// A player counts as sitting at a side only when it is clearly nearer than the top or the bottom.
const SIDE_BIAS = 0.7;

const clamp = (value, margin, limit) => Math.min(limit - margin, Math.max(margin, value));
const isAtSide = ({ x, y }, { width, height }) => Math.min(x, width - x) < Math.min(y, height - y) * SIDE_BIAS;
const fitsSideways = ({ width, height, labelWidth }) => height > labelWidth && width > labelWidth * 1.5;

// From a share of the pad to pixels, with the whole marker inside.
export const locate = (spot, { width, height, marker }) => ({
  x: clamp(spot.x * width, marker / 2, width),
  y: clamp(spot.y * height, marker / 2, height),
});

export function findFingerAt(fingers, spot, pad) {
  const target = locate(spot, pad);
  return fingers.find((finger) => {
    const { x, y } = locate(finger.spot, pad);
    return Math.hypot(x - target.x, y - target.y) < pad.marker / 2;
  });
}

const findLevelFacing = ({ y }, { height }) => (y < height / 2 ? 180 : 0);

// How many degrees to turn something so that the owner of the finger reads it straight.
export function findFacing(point, pad) {
  if (isAtSide(point, pad)) return point.x < pad.width / 2 ? 90 : -90;
  return findLevelFacing(point, pad);
}

export function placeLabel(point, pad) {
  const { width, height, marker, labelWidth } = pad;
  const turn = fitsSideways(pad) ? findFacing(point, pad) : findLevelFacing(point, pad);
  const reach = marker * LABEL_REACH;
  const middle = { x: clamp(point.x, labelWidth / 2, width), y: clamp(point.y, labelWidth / 2, height) };
  return {
    0: { x: middle.x, y: point.y - reach, turn },
    180: { x: middle.x, y: point.y + reach, turn },
    90: { x: point.x + reach, y: middle.y, turn },
    [-90]: { x: point.x - reach, y: middle.y, turn },
  }[turn];
}

export const findReach = ({ x, y }, { width, height }) => Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
