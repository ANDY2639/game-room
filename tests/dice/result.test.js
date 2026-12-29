import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { announceResult, describeResult, describeThrow, findDoubles, sumDice } from '../../www/games/dice/src/result.js';

const roll = (...pairs) => pairs.map(([kind, value]) => ({ kind, value }));
const d6 = (...values) => roll(...values.map((value) => ['d6', value]));
const FIVE = d6(1, 2, 3, 4, 6);

describe('doubles', () => {
  const cases = [
    ['two equal dice of the same kind', d6(4, 4), [0, 1]],
    ['three equal dice, all of them', d6(2, 5, 2, 2), [0, 2, 3]],
    ['two pairs at once', d6(1, 3, 1, 3, 6), [0, 1, 2, 3]],
    ['only the equal dice of a mixed set', roll(['d4', 2], ['d6', 6], ['d6', 6], ['d8', 6]), [1, 2]],
    ['nothing when kinds differ', roll(['d6', 5], ['d8', 5]), []],
    ['nothing with different numbers', d6(1, 2), []],
    ['nothing with a single die', d6(6), []],
  ];
  for (const [name, dice, expected] of cases) it(`are ${name}`, () => assert.deepEqual(findDoubles(dice), expected));
});

describe('result', () => {
  it('adds every die, a 00 as one hundred', () => assert.equal(sumDice(roll(['d100', 100], ['d6', 4])), 104));

  it('shows just the number for one die', () => assert.deepEqual(describeResult(d6(5)), { lead: '', total: '5' }));

  it('shows the sum for two to four dice', () => {
    assert.deepEqual(describeResult(d6(4, 4)), { lead: '4 + 4 =', total: '8' });
    assert.deepEqual(describeResult(d6(1, 2, 3, 4)), { lead: '1 + 2 + 3 + 4 =', total: '10' });
  });

  it('shows only the total for more', () => assert.deepEqual(describeResult(FIVE), { lead: 'Total', total: '16' }));

  it('is announced in words, doubles included', () => {
    assert.equal(announceResult(d6(5)), 'Resultado: 5');
    assert.equal(announceResult(d6(4, 4)), 'Resultado: 4 + 4 = 8. ¡Doble!');
  });
});

describe('a throw in the history', () => {
  it('reads as in the design', () => {
    assert.deepEqual(describeThrow(d6(5)), { label: '1 D6', total: '5', isDouble: false });
    assert.deepEqual(describeThrow(d6(2, 5)), { label: '2 + 5', total: '7', isDouble: false });
    assert.deepEqual(describeThrow(d6(4, 4)), { label: '4 + 4, doble', total: '8', isDouble: true });
    assert.deepEqual(describeThrow(FIVE), { label: '5 dados', total: '16', isDouble: false });
    assert.deepEqual(describeThrow([...FIVE, ...d6(6)]), { label: '6 dados, doble', total: '22', isDouble: true });
  });
});
