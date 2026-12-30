import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { describePrompt, describeStatus } from '../../www/games/turns/src/wording.js';

const withFingers = (count, changes) => ({ mode: 'first', phase: 'waiting', order: [], fingers: Array.from({ length: count }, (_, id) => ({ id })), ...changes });

describe('turns wording', () => {
  it('invites everyone, and then whoever is missing', () => {
    assert.deepEqual([describePrompt(withFingers(0)), describeStatus(withFingers(0))], ['Pongan un dedo cada uno', 'De 2 a 10 personas']);
    assert.deepEqual([describePrompt(withFingers(1)), describeStatus(withFingers(1))], ['Falta alguien más', 'Falta alguien más']);
  });

  it('asks to hold still during the countdown', () => {
    assert.equal(describeStatus(withFingers(4, { phase: 'counting' })), '4 dedos, no los levanten');
  });

  it('says what is being chosen, and never a turn beyond the last', () => {
    assert.equal(describeStatus(withFingers(3, { phase: 'choosing' })), 'Escogiendo…');
    assert.equal(describeStatus(withFingers(3, { phase: 'choosing', mode: 'order', order: [2] })), 'Escogiendo el turno 2…');
    assert.equal(describeStatus(withFingers(3, { phase: 'choosing', mode: 'order', order: [2, 0, 1] })), 'Escogiendo el turno 3…');
  });

  it('announces the result', () => {
    assert.equal(describeStatus(withFingers(3, { phase: 'chosen' })), '¡Ya hay quien empiece!');
    assert.equal(describeStatus(withFingers(3, { phase: 'ordered' })), '¡Ese es el orden!');
  });
});
