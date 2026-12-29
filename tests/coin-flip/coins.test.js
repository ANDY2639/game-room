import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { addThrow, countSides, flipCoins, LATEST_LIMIT, resizeCoins } from '../../www/games/coin-flip/src/coins.js';
import { createSeededRandom } from '../dice/seeded-random.js';

const createSequence = (values) => () => values.shift();

describe('flipping the coins', () => {
  it('gives each coin its own result', () => {
    assert.deepEqual(flipCoins(3, createSequence([0.1, 0.9, 0.49])), ['heads', 'tails', 'heads']);
    assert.deepEqual(flipCoins(2, createSequence([0.5, 0])), ['tails', 'heads']);
  });

  it('is fair, and one coin says nothing about the next', () => {
    const random = createSeededRandom(7);
    const throws = Array.from({ length: 8000 }, () => flipCoins(3, random).join(' '));
    const outcomes = Map.groupBy(throws, (sides) => sides);
    assert.equal(outcomes.size, 8);
    for (const [outcome, { length }] of outcomes) assert.ok(length > 850 && length < 1150, `${outcome}: ${length} of 8000`);
  });
});

describe('changing how many coins there are', () => {
  it('keeps the coins already there and adds new ones showing heads', () => {
    assert.deepEqual(resizeCoins(['tails'], 3), ['tails', 'heads', 'heads']);
    assert.deepEqual(resizeCoins(['tails', 'heads', 'tails'], 1), ['tails']);
  });
});

describe('counting and remembering', () => {
  it('counts each side', () => {
    assert.deepEqual(countSides(['heads', 'tails', 'heads']), { heads: 2, tails: 1 });
  });

  it('adds up every coin and keeps each throw together, the latest first', () => {
    const first = addThrow({ totals: { heads: 0, tails: 0 }, latest: [] }, ['tails']);
    assert.deepEqual(addThrow(first, ['heads', 'tails', 'heads']), {
      totals: { heads: 2, tails: 2 },
      latest: [['heads', 'tails', 'heads'], ['tails']],
    });
  });

  it('goes on counting the throws it no longer lists', () => {
    let record = { totals: { heads: 0, tails: 0 }, latest: [] };
    for (let index = 0; index < LATEST_LIMIT + 4; index += 1) record = addThrow(record, ['heads', 'tails']);
    assert.equal(record.latest.length, LATEST_LIMIT);
    assert.deepEqual(record.totals, { heads: LATEST_LIMIT + 4, tails: LATEST_LIMIT + 4 });
  });
});
