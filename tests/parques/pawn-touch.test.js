import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { findTouchedPawn } from '../../www/games/parques/src/pawn-touch.js';

const REACH = 30;
const touch = (point, places) => findTouchedPawn(point, places, REACH);

describe('parques touch', () => {
  it('reaches a pawn from around it, not only on it', () => {
    const places = [{ pawn: 2, x: 100, y: 100 }];
    assert.equal(touch({ x: 125, y: 90 }, places), 2);
  });

  it('means nothing on the squares: players count on them with a finger', () => {
    assert.equal(touch({ x: 140, y: 100 }, [{ pawn: 2, x: 100, y: 100 }]), null);
    assert.equal(touch({ x: 0, y: 0 }, []), null);
  });

  it('chooses the nearest of the pawns that share a square', () => {
    const places = [{ pawn: 0, x: 90, y: 100 }, { pawn: 1, x: 110, y: 100 }];
    assert.deepEqual([touch({ x: 70, y: 100 }, places), touch({ x: 98, y: 100 }, places), touch({ x: 135, y: 105 }, places)], [0, 0, 1]);
  });
});
