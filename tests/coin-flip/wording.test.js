import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { announceSides, describeSides, exclaimSides } from '../../www/games/coin-flip/src/wording.js';

const H = 'heads';
const T = 'tails';

describe('coin wording', () => {
  it('reads as approved with one coin', () => {
    assert.deepEqual([announceSides([H]), announceSides([T])], ['Salió cara', 'Salió sello']);
    assert.deepEqual([exclaimSides([H]), exclaimSides([T])], ['¡Cara!', '¡Sello!']);
  });

  it('counts several coins, in singular and plural', () => {
    const wordings = [[[H, T], '1 cara y 1 sello'], [[T, H, H], '2 caras y 1 sello'], [[T, H, T], '1 cara y 2 sellos'], [[H, H], '2 caras'], [[T, T, T], '3 sellos']];
    for (const [sides, wording] of wordings) {
      assert.equal(describeSides(sides), wording);
      assert.equal(announceSides(sides), wording);
      assert.equal(exclaimSides(sides), `¡${wording}!`);
    }
  });
});
