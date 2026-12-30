// The frames of a pawn that jumps, in board units, evenly spread in time.
import { getAngleOnJump, getPointOnJump } from './geometry.js';

// Per jump. A short hop looks round with few of them; the browser fills in the rest.
const HOP_FRAMES = 6;
const LONG_JUMP_FRAMES = 24;
const LONG_JUMP = 200;

const countFrames = ({ start, end }) => (Math.hypot(end.x - start.x, end.y - start.y) > LONG_JUMP ? LONG_JUMP_FRAMES : HOP_FRAMES);

// growth is how much bigger the pawn looks at the top of each jump.
export function listFrames(jumps, growth = 1) {
  const frameCount = Math.max(...jumps.map(countFrames));
  const listJumpFrames = (jump) => Array.from({ length: frameCount }, (_, index) => {
    const ratio = (index + 1) / frameCount;
    return { ...getPointOnJump(jump, ratio), scale: 1 + (growth - 1) * 4 * ratio * (1 - ratio), angle: getAngleOnJump(jump, ratio) };
  });
  return [{ ...jumps[0].start, scale: 1, angle: getAngleOnJump(jumps[0], 0) }, ...jumps.flatMap(listJumpFrames)];
}
