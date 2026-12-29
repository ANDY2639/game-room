import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { JSDOM } from 'jsdom';
import { createFlatStage } from '../../www/games/dice/src/flat-stage.js';

describe('dice without 3D', () => {
  let container, stage;

  beforeEach(() => {
    container = new JSDOM('<div></div>').window.document.querySelector('div');
    stage = createFlatStage(container, { random: () => 0.99, rollTime: 0 });
  });

  it('explains it kindly and shows the dice', () => {
    stage.showDice([{ kind: 'd6', value: 5 }, { kind: 'd100', value: 100 }]);
    assert.match(container.textContent, /3D/);
    assert.deepEqual([...container.querySelectorAll('[data-die]')].map((die) => die.textContent), ['5', '00']);
  });

  it('throws at random and shows what came out', async () => {
    const dice = await stage.throwDice(['d6', 'd20']);
    assert.deepEqual(dice, [{ kind: 'd6', value: 6 }, { kind: 'd20', value: 20 }]);
    assert.deepEqual([...container.querySelectorAll('[data-die]')].map((die) => die.textContent), ['6', '20']);
  });

  it('marks only the dice that are alike', () => {
    stage.showDice([{ kind: 'd6', value: 5 }, { kind: 'd8', value: 5 }, { kind: 'd6', value: 5 }]);
    stage.highlight([0, 2]);
    assert.deepEqual([...container.querySelectorAll('[data-die]')].map((die) => 'highlighted' in die.dataset), [true, false, true]);
  });
});
