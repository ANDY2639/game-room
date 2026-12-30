import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { addFinger, FINGER_COLORS, liftFinger, moveFinger } from '../../www/games/turns/src/fingers.js';

const spot = { x: 0.5, y: 0.5 };
const place = (...ids) => ids.reduce((fingers, id) => addFinger(fingers, { id, spot }), []);

describe('fingers', () => {
  it('are up to ten, each one with its own colour', () => {
    const fingers = place(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11);
    assert.deepEqual(fingers.map(({ id }) => id), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    assert.equal(new Set(fingers.map(({ color }) => color)).size, 10);
  });

  it('take the colour of one that left', () => {
    const fingers = addFinger(liftFinger(place(1, 2, 3), 2), { id: 4, spot });
    assert.deepEqual(fingers.map(({ id, color }) => [id, color]), [[1, FINGER_COLORS[0]], [3, FINGER_COLORS[2]], [4, FINGER_COLORS[1]]]);
  });

  it('move alone, without changing colour', () => {
    const [first, second] = moveFinger(place(1, 2), { id: 2, spot: { x: 0.1, y: 0.9 } });
    assert.deepEqual([first.spot, second.spot, second.color], [spot, { x: 0.1, y: 0.9 }, FINGER_COLORS[1]]);
  });

  it('stay as they were when an unknown one moves or leaves', () => {
    const fingers = place(1, 2);
    assert.deepEqual(liftFinger(fingers, 99), fingers);
    assert.deepEqual(moveFinger(fingers, { id: 99, spot: { x: 0, y: 0 } }), fingers);
  });
});
