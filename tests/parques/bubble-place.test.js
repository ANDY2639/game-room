import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { placeBubble } from '../../www/games/parques/src/bubble-place.js';

const TABLE = { width: 760, height: 760 };
const SIZE = { width: 220, height: 80 };
const place = (pawn, others = [], size = SIZE) => placeBubble({ pawn, size, table: TABLE, others });
const isInside = ({ x, y }, size = SIZE) => Math.abs(x) + size.width / 2 <= 380 && Math.abs(y) + size.height / 2 <= 380;
const isCovered = ({ x, y }, point, size = SIZE) => Math.abs(x - point.x) < size.width / 2 && Math.abs(y - point.y) < size.height / 2;

describe('parques bubble', () => {
  it('goes to the left of the pawn when there is room', () => {
    const { side, x } = place({ x: 0, y: 0 });
    assert.equal(side, 'left');
    assert.ok(x + SIZE.width / 2 < 0);
  });

  it('stays on the board and off its pawn, wherever the pawn is', () => {
    for (const size of [SIZE, { width: 80, height: 220 }, { width: 350, height: 130 }]) {
      for (let x = -370; x <= 370; x += 74) {
        for (let y = -370; y <= 370; y += 74) {
          const bubble = place({ x, y }, [], size);
          assert.ok(isInside(bubble, size), `${x} ${y}`);
          assert.ok(!isCovered(bubble, { x, y }, size), `${x} ${y}`);
        }
      }
    }
  });

  it('leaves in view the other pawns that can be chosen, if it can', () => {
    const pawn = { x: 0, y: 0 };
    const other = { x: -120, y: 0 };
    assert.ok(!isCovered(place(pawn, [other]), other));
  });

  it('points at the pawn', () => {
    const pawn = { x: -250, y: -375 };
    const { side, x, y, tail } = place(pawn);
    assert.equal(side, 'right');
    assert.ok(Math.abs(y + tail - pawn.y) < SIZE.height / 2 && x > pawn.x);
  });
});
