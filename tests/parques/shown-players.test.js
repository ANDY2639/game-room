import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { JAIL } from '../../www/games/parques/src/board.js';
import { chooseMachineMove } from '../../www/games/parques/src/machine.js';
import { createMatch, rollDice } from '../../www/games/parques/src/match.js';
import { showEvent } from '../../www/games/parques/src/shown-players.js';
import { playMove, startRoll } from '../../www/games/parques/src/turn.js';
import { createPlayers, createRandom, findYellowProgress, play, readProgress, setUp } from './table.js';

// What everyone sees. Whether a frozen pawn waits for its turn or is in it looks the same.
const listShown = (players) => players.map(({ pawns, isAsleep, nextDice }) => ({
  isAsleep, nextDice, pawns: pawns.map(({ progress, hasShield, freeze }) => ({ progress, hasShield, isFrozen: Boolean(freeze) })),
}));

describe('parques players as the screen shows them', () => {
  it('change one event at a time: first the move, then the capture', () => {
    const before = setUp([[4, JAIL], [findYellowProgress(9), JAIL]]);
    const { events } = play(before, [2, 3], [0, 5]);
    const moved = showEvent(before.players, events[0]);
    assert.deepEqual([readProgress({ players: moved }, 0), readProgress({ players: moved }, 1)], [[9, JAIL], [findYellowProgress(9), JAIL]]);
    assert.deepEqual(readProgress({ players: showEvent(moved, events[1]) }, 1), [JAIL, JAIL]);
  });

  it('end up exactly where the rules say, in whole matches with everything on', () => {
    for (const [seed, playerCount] of [[3, 2], [4, 2], [5, 4], [6, 4], [7, 6], [8, 6]]) {
      const random = createRandom(seed);
      let match = createMatch({ players: createPlayers(playerCount), pawnCount: 4, hasSoplo: true, hasEffects: true, disabledEffects: [] }, random);
      while (match.winner === null) {
        const step = match.roll ? playMove(match, chooseMachineMove(match)) : startRoll(match, rollDice(match, random));
        assert.deepEqual(listShown(step.events.reduce(showEvent, match.players)), listShown(step.match.players));
        match = step.match;
      }
    }
  });
});
