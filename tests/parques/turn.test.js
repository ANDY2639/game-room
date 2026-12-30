import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { JAIL } from '../../www/games/parques/src/board.js';
import { findAutomaticMove, listMovablePawns, playMove, startRoll } from '../../www/games/parques/src/turn.js';
import { AWAY, findYellowProgress, giveShield, listEvents, play, readProgress, setUp } from './table.js';

const listMovable = (match, dice) => listMovablePawns(startRoll(match, dice).match);

describe('leaving jail', () => {
  it('needs a double', () => {
    const { match } = play(setUp([[JAIL, 3], AWAY]), [3, 4], [1, 7]);
    assert.deepEqual(readProgress(match, 0), [JAIL, 10]);
  });

  it('gives three tries per turn to a player with every pawn in jail', () => {
    let match = setUp([[JAIL, JAIL], AWAY]);
    for (const triesLeft of [2, 1]) {
      const result = startRoll(match, [1, 2]);
      assert.deepEqual(listEvents(result.events, 'jail-try'), [{ type: 'jail-try', player: 0, triesLeft }]);
      assert.equal(result.match.turn, 0);
      match = result.match;
    }
    const last = startRoll(match, [1, 2]);
    assert.equal(last.match.turn, 1);
    assert.equal(last.match.jailTries, 0);
  });

  it('counts a pawn in the star as not left in jail', () => {
    assert.equal(startRoll(setUp([[JAIL, 71], AWAY]), [1, 2]).match.turn, 0);
  });

  it('brings every jailed pawn out with a double, leaving nothing to move, and rolls again', () => {
    const { match, events } = startRoll(setUp([[JAIL, JAIL, 5], [40, 41, 42]]), [4, 4]);
    assert.deepEqual(readProgress(match, 0), [0, 0, 5]);
    assert.deepEqual(listEvents(events, 'jail-exit'), [{ type: 'jail-exit', player: 0, pawns: [0, 1] }]);
    assert.equal(match.roll, null);
    assert.equal(match.turn, 0);
    assert.deepEqual(listEvents(events, 'extra-roll')[0].reasons, ['double']);
  });

  it('uses half of the double for a single jailed pawn, and moves another with the other half', () => {
    const { match } = startRoll(setUp([[JAIL, 5, 9], [40, 41, 42]]), [4, 4]);
    assert.deepEqual(readProgress(match, 0), [0, 5, 9]);
    assert.deepEqual(listMovablePawns(match), [{ pawn: 1, values: [4] }, { pawn: 2, values: [4] }]);
  });

  it('moves the newcomer with the other half when it is the only one in play', () => {
    const { match } = startRoll(setUp([[JAIL, 71], AWAY]), [4, 4]);
    assert.deepEqual(listMovablePawns(match), [{ pawn: 0, values: [4] }]);
  });

  it('captures every opponent on the exit, unless shielded', () => {
    const onExit = setUp([[JAIL, JAIL], [findYellowProgress(0), findYellowProgress(0)]]);
    const { match, events } = startRoll(giveShield(onExit, 1, 1), [2, 2]);
    assert.deepEqual(readProgress(match, 1), [JAIL, findYellowProgress(0)]);
    assert.equal(match.players[1].pawns[1].hasShield, false);
    assert.deepEqual(listEvents(events, 'capture')[0].captured, [{ player: 1, pawn: 0 }]);
    assert.equal(listEvents(events, 'shield-used')[0].against, 'capture');
  });

  it('asks no "2 or 21" with a pawn in jail', () => {
    assert.deepEqual(listMovable(setUp([[JAIL, 5], AWAY]), [1, 1]), [{ pawn: 1, values: [1] }]);
  });
});

describe('moving', () => {
  it('offers each pawn either die or the total', () => {
    assert.deepEqual(listMovable(setUp([[3, 20], AWAY]), [6, 3]), [{ pawn: 0, values: [3, 6, 9] }, { pawn: 1, values: [3, 6, 9] }]);
  });

  it('plays the other die with a different pawn', () => {
    const { match } = play(setUp([[3, 20], AWAY]), [6, 3], [0, 6]);
    assert.deepEqual(listMovablePawns(match), [{ pawn: 1, values: [3] }]);
    assert.throws(() => playMove(match, { pawn: 0, value: 3 }), RangeError);
    assert.deepEqual(readProgress(playMove(match, { pawn: 1, value: 3 }).match, 0), [9, 23]);
  });

  it('passes the turn once the roll is played', () => {
    const { match, events } = play(setUp([[3, 20], AWAY]), [6, 3], [0, 9]);
    assert.equal(match.turn, 1);
    assert.equal(match.roll, null);
    assert.deepEqual(listEvents(events, 'next-turn'), [{ type: 'next-turn', player: 1 }]);
    assert.deepEqual(listEvents(events, 'move')[0].steps, [4, 5, 6, 7, 8, 9, 10, 11, 12]);
  });

  it('gives a single pawn that can move the total, and moves it by itself', () => {
    const { match } = startRoll(setUp([[3, 71], AWAY]), [6, 3]);
    assert.deepEqual(listMovablePawns(match), [{ pawn: 0, values: [9] }]);
    assert.deepEqual(findAutomaticMove(match), { pawn: 0, value: 9 });
  });

  it('moves nothing by itself while there is something to choose', () => {
    assert.equal(findAutomaticMove(startRoll(setUp([[3, 20], AWAY]), [6, 3]).match), null);
  });

  it('needs the exact number to reach the star', () => {
    assert.deepEqual(listMovable(setUp([[69, 68], AWAY]), [3, 4]), [{ pawn: 1, values: [3] }]);
  });

  it('lets the player choose the die when the total does not fit', () => {
    const { match } = startRoll(setUp([[61, 71], AWAY]), [5, 6]);
    assert.deepEqual(listMovablePawns(match), [{ pawn: 0, values: [5, 6] }]);
    assert.equal(findAutomaticMove(match), null);
  });

  it('loses a die that no other pawn can play', () => {
    const { match, events } = play(setUp([[68, 69], AWAY]), [3, 4], [0, 3]);
    assert.deepEqual(readProgress(match, 0), [71, 69]);
    assert.equal(match.roll, null);
    assert.equal(listEvents(events, 'star').length, 1);
  });

  it('passes the turn when nothing can be played', () => {
    const { match, events } = startRoll(setUp([[69, 70], AWAY]), [3, 4]);
    assert.equal(match.turn, 1);
    assert.deepEqual(listEvents(events, 'no-move'), [{ type: 'no-move', player: 0 }]);
  });

  it('refuses to roll with a roll still to play, or the wrong number of dice', () => {
    const { match } = startRoll(setUp([[3, 20], AWAY]), [6, 3]);
    assert.throws(() => startRoll(match, [6, 3]), Error);
    assert.throws(() => startRoll(setUp([[3, 20], AWAY]), [6]), RangeError);
    assert.throws(() => startRoll(setUp([[3, 20], AWAY]), [7, 1]), RangeError);
  });
});

describe('double 1', () => {
  const setUpDoubleOne = () => setUp([[3, 20], AWAY]);

  it('is worth 2 or 21', () => {
    assert.deepEqual(listMovable(setUpDoubleOne(), [1, 1]), [{ pawn: 0, values: [1, 2, 21] }, { pawn: 1, values: [1, 2, 21] }]);
  });

  it('plays 2 with one pawn, or 1 with each of two pawns', () => {
    assert.deepEqual(readProgress(play(setUpDoubleOne(), [1, 1], [0, 2]).match, 0), [5, 20]);
    assert.deepEqual(readProgress(play(setUpDoubleOne(), [1, 1], [0, 1], [1, 1]).match, 0), [4, 21]);
  });

  it('never splits the 21: one pawn moves all of it', () => {
    const { match: after } = play(setUpDoubleOne(), [1, 1], [0, 21]);
    assert.deepEqual(readProgress(after, 0), [24, 20]);
    assert.equal(after.roll, null);
    assert.equal(after.turn, 0);
  });

  it('leaps straight to the landing square with the 21', () => {
    const [move] = listEvents(play(setUpDoubleOne(), [1, 1], [0, 21]).events, 'move');
    assert.deepEqual([move.isLeap, move.steps], [true, [24]]);
  });

  it('does not offer the 21 once a 1 has been played', () => {
    assert.deepEqual(listMovablePawns(play(setUpDoubleOne(), [1, 1], [0, 1]).match), [{ pawn: 1, values: [1] }]);
  });

  it('is played as 2 when 21 fits no pawn', () => {
    assert.deepEqual(listMovable(setUp([[60, 71], AWAY]), [1, 1]), [{ pawn: 0, values: [2] }]);
  });
});

describe('the last throw', () => {
  const setUpLocked = () => setUp([[JAIL, JAIL], AWAY]);

  it('is kept through the turn of a player: the tries and the extra rolls', () => {
    assert.equal(setUpLocked().lastDice, null);
    const tried = startRoll(setUpLocked(), [1, 2]).match;
    assert.deepEqual(tried.lastDice, [1, 2]);
    assert.deepEqual(startRoll(tried, [4, 4]).match.lastDice, [4, 4]);
  });

  it('is gone when the turn passes', () => {
    assert.equal(startRoll({ ...setUpLocked(), jailTries: 2 }, [5, 3]).match.lastDice, null);
    assert.equal(play(setUp([[3, 20], AWAY]), [6, 3], [0, 9]).match.lastDice, null);
  });
});

describe('rolling again', () => {
  it('follows every double', () => {
    const { match } = play(setUp([[3, 20], AWAY]), [2, 2], [0, 4]);
    assert.equal(match.turn, 0);
  });

  it('follows a pawn reaching the star and a capture, once', () => {
    const { match, events } = play(setUp([[66, 3], [findYellowProgress(9), 40]]), [5, 6], [0, 5], [1, 6]);
    assert.equal(match.turn, 0);
    assert.deepEqual(listEvents(events, 'extra-roll'), [{ type: 'extra-roll', player: 0, reasons: ['star', 'capture'] }]);
  });
});

describe('the end', () => {
  it('is won by the first player with every pawn in the star, at once', () => {
    const { match, events } = play(setUp([[68, 71], AWAY]), [3, 3], [0, 3]);
    assert.equal(match.winner, 0);
    assert.equal(match.roll, null);
    assert.deepEqual(listEvents(events, 'win'), [{ type: 'win', player: 0 }]);
    assert.equal(listEvents(events, 'extra-roll').length, 0);
    assert.throws(() => startRoll(match, [1, 2]), Error);
  });
});

describe('capturing', () => {
  it('sends every opponent on the landing square to jail', () => {
    const blueAt13 = (13 + 68 - 51) % 68;
    const match = setUp([[3, 30], [findYellowProgress(13), findYellowProgress(13)], [blueAt13, 40]]);
    const result = play(match, [6, 4], [0, 10]);
    assert.deepEqual(readProgress(result.match, 1), [JAIL, JAIL]);
    assert.deepEqual(readProgress(result.match, 2), [JAIL, 40]);
    assert.deepEqual(listEvents(result.events, 'capture'), [{ type: 'capture', player: 0, pawn: 0, captured: [{ player: 1, pawn: 0 }, { player: 1, pawn: 1 }, { player: 2, pawn: 0 }] }]);
  });

  it('does not capture on the way, only where the total lands', () => {
    const { match } = play(setUp([[3, 30], [findYellowProgress(6), 40]]), [3, 4], [0, 7]);
    assert.deepEqual(readProgress(match, 1), [findYellowProgress(6), 40]);
  });

  for (const [name, square] of [['a safe square', 7], ['another safe square', 12], ['an exit', 17]]) {
    it(`captures nobody on ${name}`, () => {
      const { match, events } = play(setUp([[square - 3, 30], [findYellowProgress(square), 40]]), [1, 2], [0, 3]);
      assert.deepEqual(readProgress(match, 1), [findYellowProgress(square), 40]);
      assert.equal(listEvents(events, 'capture').length, 0);
      assert.equal(match.turn, 1);
    });
  }
});
