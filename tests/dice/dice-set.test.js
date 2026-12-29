import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { MAX_DICE, addDie, canAddDie, canRemoveDie, countDice, removeDie } from '../../www/games/dice/src/dice-set.js';

const oneD6 = [{ kind: 'd6', value: 5 }];
const always = () => 0;
const fill = (dice) => (canAddDie(dice) ? fill(addDie(dice, 'd6', always)) : dice);

describe('the dice on the tray', () => {
  it('keeps the kinds together, in the order of the controls', () => {
    const dice = ['d20', 'd4', 'd6'].reduce((current, kind) => addDie(current, kind, always), oneD6);
    assert.deepEqual(dice.map(({ kind }) => kind), ['d4', 'd6', 'd6', 'd20']);
    assert.equal(countDice(dice, 'd6'), 2);
    assert.equal(countDice(dice, 'd8'), 0);
  });

  it('gives a new die a face of its own kind to show', () => {
    assert.deepEqual(addDie(oneD6, 'd100', () => 0.999).at(-1), { kind: 'd100', value: 100 });
    assert.deepEqual(addDie(oneD6, 'd20', () => 0).at(-1), { kind: 'd20', value: 1 });
  });

  it('removes the last die of the kind and leaves the others as they were', () => {
    const dice = [...oneD6, { kind: 'd6', value: 2 }, { kind: 'd8', value: 3 }];
    assert.deepEqual(removeDie(dice, 'd6'), [{ kind: 'd6', value: 5 }, { kind: 'd8', value: 3 }]);
  });

  it('never goes below one die in total', () => {
    assert.equal(canRemoveDie(oneD6, 'd6'), false);
    assert.equal(canRemoveDie([...oneD6, { kind: 'd8', value: 3 }], 'd6'), true);
    assert.equal(canRemoveDie([...oneD6, { kind: 'd8', value: 3 }], 'd4'), false);
  });

  it('stops at the maximum', () => {
    assert.equal(fill(oneD6).length, MAX_DICE);
    assert.equal(canAddDie(fill(oneD6)), false);
  });
});
