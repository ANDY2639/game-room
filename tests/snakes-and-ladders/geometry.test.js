import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { centerOf, restingSpot, snakeSpine, spotInCell } from '../../www/games/snakes-and-ladders/src/geometry.js';
import { MAX_PLAYERS } from '../../www/games/snakes-and-ladders/src/rules.js';

describe('geometry', () => {
  it('fits up to 6 pawns in a cell without covering one another completely', () => {
    for (let total = 1; total <= MAX_PLAYERS; total++) {
      const spots = Array.from({ length: total }, (_, k) => spotInCell(k, total));
      assert.equal(new Set(spots.map((spot) => `${spot.dx},${spot.dy}`)).size, total);
      assert.ok(spots.every((spot) => Math.abs(spot.dx) <= 35 && Math.abs(spot.dy) <= 35));
    }
  });

  it('keeps whoever has not thrown out of the board', () => {
    assert.ok(restingSpot([{ pos: 0 }, { pos: 5 }], 0).x < 0);
    assert.deepEqual(restingSpot([{ pos: 0 }, { pos: 5 }], 1), { x: 450, y: 958, scale: 1 });
  });

  it('draws a snake from the middle of one cell to the middle of the other', () => {
    const spine = snakeSpine(99, 41);
    for (const [point, cell] of [[spine[0], 99], [spine.at(-1), 41]]) {
      const { x, y } = centerOf(cell);
      assert.ok(Math.hypot(point.x - x, point.y - y) < 1e-9);
    }
  });
});
