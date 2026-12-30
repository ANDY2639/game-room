import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { getBoard } from '../../www/games/parques/src/board.js';
import { getCenter, traceLeap, traceWalk } from '../../www/games/parques/src/geometry.js';
import { listFrames } from '../../www/games/parques/src/pawn-motion.js';

const board = getBoard(4);
const isNear = (point, other) => Math.hypot(point.x - other.x, point.y - other.y) < 0.01;

describe('parques pawn motion', () => {
  it('passes over every square of a walk', () => {
    const start = getCenter(board, 'red', 3);
    const frames = listFrames(traceWalk(board, 'red', start, [4, 5, 6]));
    assert.ok(isNear(frames[0], start));
    for (const progress of [4, 5, 6]) assert.ok(frames.some((frame) => isNear(frame, getCenter(board, 'red', progress))), `${progress}`);
    assert.ok(isNear(frames.at(-1), getCenter(board, 'red', 6)));
  });

  it('spends the same time on every hop', () => {
    const frames = listFrames(traceWalk(board, 'red', getCenter(board, 'red', 3), [4, 5]));
    assert.ok(isNear(frames[(frames.length - 1) / 2], getCenter(board, 'red', 4)));
  });

  it('says where a rocket points: up as it leaves, down as it lands', () => {
    const angles = listFrames([traceLeap({ x: 0, y: 0 }, { x: 100, y: 0 })]).map(({ angle }) => angle);
    assert.ok(angles[0] > 0 && angles[0] < 45);
    assert.ok(angles.at(-1) > 135 && angles.at(-1) < 180);
    angles.slice(1).forEach((angle, index) => assert.ok(angle > angles[index]));
  });

  it('makes the pawn bigger only while it is in the air', () => {
    const frames = listFrames([traceLeap(getCenter(board, 'blue', 4), getCenter(board, 'blue', 25))], 2.5);
    assert.deepEqual([frames[0].scale, frames.at(-1).scale], [1, 1]);
    assert.equal(Math.max(...frames.map(({ scale }) => scale)), 2.5);
  });
});
