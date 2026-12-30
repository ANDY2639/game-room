import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { getBoard, JAIL } from '../../www/games/parques/src/board.js';
import { chooseMachineMove } from '../../www/games/parques/src/machine.js';
import { createMatch, rollDice } from '../../www/games/parques/src/match.js';
import { listMovablePawns, playMove, startRoll } from '../../www/games/parques/src/turn.js';
import { createPlayers, createRandom } from './table.js';

const ROLL_LIMIT = 20000;
const VARIANTS = [2, 3, 4, 5, 6].flatMap((playerCount) => [2, 3, 4].flatMap((pawnCount) => [false, true].flatMap((hasSoplo) => [false, true].map((hasEffects) => ({ playerCount, pawnCount, hasSoplo, hasEffects })))));

function assertSound({ players, pawnCount }) {
  const { starProgress } = getBoard(players.length);
  for (const { pawns } of players) {
    assert.equal(pawns.length, pawnCount);
    for (const { progress } of pawns) assert.ok(Number.isInteger(progress) && progress >= JAIL && progress <= starProgress, `pawn on ${progress}`);
  }
}

// Any move on offer, as a child might choose it.
function chooseAnyMove(match, random) {
  const moves = listMovablePawns(match).flatMap(({ pawn, values }) => values.map((value) => ({ pawn, value })));
  return moves[Math.floor(random() * moves.length)];
}

function playWholeMatch({ playerCount, ...settings }, seed, chooseMove) {
  const random = createRandom(seed);
  let match = createMatch({ ...settings, players: createPlayers(playerCount), disabledEffects: [] }, random);
  let soploCount = 0;
  for (let roll = 0; roll < ROLL_LIMIT && match.winner === null; roll += 1) {
    let { match: current, events } = startRoll(match, rollDice(match, random));
    while (current.roll) {
      const next = playMove(current, chooseMove(current, random));
      current = next.match;
      events = [...events, ...next.events];
    }
    soploCount += events.filter(({ type }) => type === 'soplo').length;
    match = JSON.parse(JSON.stringify(current));
    assertSound(match);
  }
  return { match, soploCount };
}

function assertWon({ winner, players }, variant) {
  assert.notEqual(winner, null, JSON.stringify(variant));
  assert.ok(players[winner].pawns.every(({ progress }) => progress === getBoard(players.length).starProgress));
}

describe('whole matches', () => {
  it('between machines always end with a winner, without losing a pawn, and nobody is blown', () => {
    VARIANTS.forEach((variant, index) => {
      const { match, soploCount } = playWholeMatch(variant, index + 1, chooseMachineMove);
      assertWon(match, variant);
      assert.equal(soploCount, 0);
    });
  });

  it('with any move on offer also end with a winner', () => {
    VARIANTS.forEach((variant, index) => assertWon(playWholeMatch(variant, index + 100, chooseAnyMove).match, variant));
  });
});
