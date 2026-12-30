import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { findFacing, findFingerAt, findReach, locate, placeLabel } from '../../www/games/turns/src/layout.js';

const landscape = { width: 1216, height: 662, marker: 150, labelWidth: 520 };
const portrait = { width: 358, height: 678, marker: 116, labelWidth: 310 };

describe('place of a finger', () => {
  it('follows the size of the pad', () => {
    assert.deepEqual(locate({ x: 0.5, y: 0.5 }, landscape), { x: 608, y: 331 });
    assert.deepEqual(locate({ x: 0.5, y: 0.5 }, portrait), { x: 179, y: 339 });
  });

  it('keeps the whole marker inside, even in a corner', () => {
    assert.deepEqual(locate({ x: 0, y: 1 }, landscape), { x: 75, y: 587 });
  });
});

describe('finger under the mouse', () => {
  const fingers = [{ id: 1, spot: { x: 0.2, y: 0.5 } }, { id: 2, spot: { x: 0, y: 0 } }];

  it('is found anywhere on its marker', () => {
    assert.equal(findFingerAt(fingers, { x: 0.25, y: 0.5 }, landscape)?.id, 1);
    assert.equal(findFingerAt(fingers, { x: 0.01, y: 0.02 }, landscape)?.id, 2);
  });

  it('is none away from every marker', () => {
    assert.equal(findFingerAt(fingers, { x: 0.8, y: 0.5 }, landscape), undefined);
  });
});

describe('side a player sits at', () => {
  it('is the nearest edge', () => {
    assert.equal(findFacing({ x: 608, y: 580 }, landscape), 0);
    assert.equal(findFacing({ x: 608, y: 80 }, landscape), 180);
    assert.equal(findFacing({ x: 80, y: 331 }, landscape), 90);
    assert.equal(findFacing({ x: 1130, y: 331 }, landscape), -90);
  });
});

describe('words for the winner', () => {
  it('are read from the winner’s side, between the finger and the middle', () => {
    assert.deepEqual(placeLabel({ x: 608, y: 580 }, landscape), { x: 608, y: 385, turn: 0 });
    assert.deepEqual(placeLabel({ x: 608, y: 80 }, landscape), { x: 608, y: 275, turn: 180 });
    assert.deepEqual(placeLabel({ x: 80, y: 331 }, landscape), { x: 275, y: 331, turn: 90 });
    assert.deepEqual(placeLabel({ x: 1130, y: 331 }, landscape), { x: 935, y: 331, turn: -90 });
  });

  it('never leave the pad', () => {
    assert.deepEqual(placeLabel({ x: 80, y: 580 }, landscape), { x: 260, y: 385, turn: 0 });
    assert.deepEqual(placeLabel({ x: 80, y: 280 }, landscape), { x: 275, y: 280, turn: 90 });
  });

  it('stay level where they do not fit sideways', () => {
    assert.equal(placeLabel({ x: 60, y: 400 }, portrait).turn, 0);
    assert.equal(placeLabel({ x: 60, y: 300 }, portrait).turn, 180);
  });
});

describe('colour of the winner', () => {
  it('reaches the farthest corner', () => {
    assert.equal(findReach({ x: 0, y: 0 }, { width: 30, height: 40 }), 50);
    assert.equal(findReach({ x: 30, y: 10 }, { width: 30, height: 40 }), Math.hypot(30, 30));
  });
});
