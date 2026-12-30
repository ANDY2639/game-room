import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { JAIL } from '../../www/games/parques/src/board.js';
import { chooseMachineMove } from '../../www/games/parques/src/machine.js';
import { playMove, startRoll } from '../../www/games/parques/src/turn.js';
import { findYellowProgress, giveShield, listEvents, readProgress, setUp } from './table.js';

function playMachine(match, dice) {
  let { match: current, events } = startRoll(match, dice);
  while (current.roll) {
    const next = playMove(current, chooseMachineMove(current));
    current = next.match;
    events = [...events, ...next.events];
  }
  return { match: current, events };
}
const playReds = (match, dice = [1, 2]) => readProgress(playMachine(match, dice).match, 0);

describe('the machine', () => {
  it('takes as many captures as the roll allows, so it is never blown', () => {
    const match = setUp([[3, 20, 45], [findYellowProgress(9), findYellowProgress(23), 50]], { hasSoplo: true });
    const { match: after, events } = playMachine(match, [6, 3]);
    assert.deepEqual(readProgress(after, 0), [9, 23, 45]);
    assert.equal(listEvents(events, 'soplo').length, 0);
  });

  it('captures rather than entering the star', () => {
    assert.deepEqual(playReds(setUp([[68, 3], [findYellowProgress(6), 40]])), [68, 6]);
  });

  it('brings a pawn into the star rather than reaching a safe square', () => {
    assert.equal(playReds(setUp([[68, 4], [50, 51]]))[0], 71);
  });

  it('reaches a safe square rather than moving the leader', () => {
    assert.deepEqual(playReds(setUp([[30, 4], [50, 51]])), [30, 7]);
  });

  it('reaches an exit nobody can capture it on', () => {
    assert.deepEqual(playReds(setUp([[30, 14], [40, 41], [40, 41], [40, 41]])), [30, 17]);
  });

  it('does not count an exit as safe while its owner has pawns in jail', () => {
    // Square 17 is the exit of green, the second player.
    assert.deepEqual(playReds(setUp([[30, 14], [JAIL, 41], [40, 41], [40, 41]])), [33, 14]);
  });

  it('otherwise moves the pawn closest to the star', () => {
    assert.deepEqual(playReds(setUp([[20, 30], [60, 61]]), [2, 3]), [20, 35]);
  });

  it('plays 21 when nothing else is better', () => {
    assert.deepEqual(playReds(setUp([[20, 71], [40, 41]]), [1, 1]), [41, 71]);
  });

  it('does not know where the buffs and debuffs are', () => {
    const match = setUp([[20, 30], [60, 61]], { effects: { 35: { type: 'jail' } } });
    assert.equal(playReds(match, [2, 3])[1], JAIL);
  });

  it('knows a shield stops its capture', () => {
    assert.deepEqual(playReds(giveShield(setUp([[3, 30], [findYellowProgress(6), 60]]), 1, 0)), [3, 33]);
  });
});
