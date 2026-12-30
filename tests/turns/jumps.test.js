import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { planJumps } from '../../www/games/turns/src/jumps.js';
import { findJumpTimes } from '../../www/games/turns/src/timing.js';

// Walks evenly through every value, so that each choice comes up as often as it should.
function createEvenRandom(steps) {
  let step = 0;
  return () => {
    step = (step + 1) % steps;
    return step / steps;
  };
}

describe('jumps of the light', () => {
  it('are as many as asked and never stay on the same finger', () => {
    const jumps = planJumps([1, 2, 3], 16, Math.random);
    assert.equal(jumps.length, 16);
    assert.ok(jumps.every((id, index) => id !== jumps[index - 1]));
  });

  it('go straight to the only finger there is', () => {
    assert.deepEqual(planJumps([7], 16, Math.random), [7]);
  });

  it('land on every finger just as often', () => {
    const random = createEvenRandom(5);
    const landings = { a: 0, b: 0, c: 0, d: 0, e: 0 };
    for (let round = 0; round < 1000; round += 1) landings[planJumps(Object.keys(landings), 1, random).at(-1)] += 1;
    assert.deepEqual(Object.values(landings), [200, 200, 200, 200, 200]);
  });

  it('do not depend on how the light got there', () => {
    // The first number drawn decides who wins; the rest only paint the way.
    for (const [value, winner] of [[0, 'a'], [0.4, 'b'], [0.99, 'c']]) {
      const draws = [value];
      assert.equal(planJumps(['a', 'b', 'c'], 12, () => draws.shift() ?? Math.random()).at(-1), winner);
    }
  });

  it('start fast and slow down', () => {
    const { starts, end } = findJumpTimes(16);
    const gaps = starts.slice(1).map((start, index) => start - starts[index]);
    assert.deepEqual([starts.length, starts[0], gaps[0]], [16, 0, 80]);
    assert.ok(gaps.every((gap, index) => index === 0 || gap > gaps[index - 1]));
    assert.ok(end > starts.at(-1) + 500);
  });
});
