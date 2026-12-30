import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { JAIL } from '../../www/games/parques/src/board.js';
import { listMovablePawns, playMove, startRoll } from '../../www/games/parques/src/turn.js';
import { AWAY, findYellowProgress, giveShield, listEvents, play, readProgress, setUp } from './table.js';

// Pawn 0 starts on square 3 and lands on square 10 with a total of 7.
const start = (effect, away = AWAY) => setUp([[3, 30], away], { effects: { 10: effect } });
const land = (match) => play(match, [3, 4], [0, 7]);

describe('buffs and debuffs found', () => {
  it('are shown and used up', () => {
    const { match, events } = land(start({ type: 'shield' }));
    assert.deepEqual(listEvents(events, 'found'), [{ type: 'found', player: 0, pawn: 0, effect: { type: 'shield' } }]);
    assert.deepEqual(match.effects, {});
    assert.equal(match.players[0].pawns[0].hasShield, true);
  });

  it('are not triggered by passing over them', () => {
    const { match } = play(start({ type: 'jail' }), [3, 5], [0, 8]);
    assert.deepEqual(readProgress(match, 0), [11, 30]);
    assert.ok(match.effects[10]);
  });

  it('a booster moves the pawn forward', () => {
    const { match, events } = land(start({ type: 'booster', distance: 4 }));
    assert.deepEqual(readProgress(match, 0), [14, 30]);
    assert.deepEqual(listEvents(events, 'move')[1], { type: 'move', player: 0, pawn: 0, cause: 'booster', steps: [11, 12, 13, 14] });
  });

  it('a mine sends the pawn back', () => {
    assert.deepEqual(readProgress(land(start({ type: 'mine', distance: 2 })).match, 0), [8, 30]);
  });

  it('a mine never sends the pawn behind its own exit', () => {
    // Yellow leaves from square 34 of the track.
    const match = setUp([AWAY, [0, 30]], { effects: { 37: { type: 'mine', distance: 6 } }, turn: 1 });
    assert.deepEqual(readProgress(play(match, [1, 2], [0, 3]).match, 1), [0, 30]);
  });

  it('a pawn moved by one captures where it ends up', () => {
    const { match, events } = land(start({ type: 'booster', distance: 3 }, [findYellowProgress(13), 40]));
    assert.deepEqual(readProgress(match, 1), [JAIL, 40]);
    assert.equal(match.turn, 0);
    assert.equal(listEvents(events, 'capture').length, 1);
  });

  it('"tira otra vez" gives one more roll', () => {
    assert.equal(land(start({ type: 'extra-roll' })).match.turn, 0);
  });

  it('"a la cárcel" sends the pawn to jail', () => {
    const { match, events } = land(start({ type: 'jail' }));
    assert.deepEqual(readProgress(match, 0), [JAIL, 30]);
    assert.equal(listEvents(events, 'jailed').length, 1);
  });

  it('"a dormir" loses the next turn, only once', () => {
    const { match } = land(start({ type: 'sleep' }));
    const result = play(match, [1, 2], [0, 3]);
    assert.equal(result.match.turn, 1);
    assert.deepEqual(listEvents(result.events, 'turn-skipped'), [{ type: 'turn-skipped', player: 0 }]);
    assert.equal(result.match.players[0].isAsleep, false);
  });

  it('"a dormir" still lets an extra roll already won be played first', () => {
    const match = setUp([[6, 30], AWAY], { effects: { 10: { type: 'sleep' } } });
    const { match: after } = play(match, [2, 2], [0, 4]);
    assert.equal(after.turn, 0);
    assert.equal(after.players[0].isAsleep, true);
  });
});

describe('the special ones', () => {
  it('"supercohete" takes the pawn to the safe square where its lane begins, in one flight', () => {
    const { match, events } = land(start({ type: 'rocket' }));
    assert.deepEqual(readProgress(match, 0), [63, 30]);
    assert.deepEqual(listEvents(events, 'move')[1], { type: 'move', player: 0, pawn: 0, cause: 'rocket', steps: [63] });
  });

  it('"supercohete" goes further on the board for six', () => {
    const match = setUp([[3, 30], ...Array(5).fill([20, 21])], { effects: { 10: { type: 'rocket' } } });
    assert.equal(readProgress(land(match).match, 0)[0], 97);
  });

  it('"a la salida" takes the pawn back to its own exit, not to jail', () => {
    const { match, events } = land(start({ type: 'exit' }));
    assert.deepEqual(readProgress(match, 0), [0, 30]);
    assert.deepEqual(listEvents(events, 'move')[1], { type: 'move', player: 0, pawn: 0, cause: 'exit', steps: [0] });
    assert.equal(listEvents(events, 'jailed').length, 0);
  });

  for (const [type, square] of [['rocket', 63], ['exit', 0]]) {
    it(`capture nobody where the pawn ends: ${type}`, () => {
      const { match, events } = land(start({ type }, [findYellowProgress(square), 40]));
      assert.deepEqual(readProgress(match, 1), [findYellowProgress(square), 40]);
      assert.equal(listEvents(events, 'capture').length, 0);
    });
  }

  it('never count for soplo', () => {
    for (const type of ['rocket', 'exit', 'swap']) {
      const { events } = land({ ...start({ type }, [findYellowProgress(14), findYellowProgress(15)]), hasSoplo: true });
      assert.equal(listEvents(events, 'soplo').length, 0, type);
    }
  });
});

describe('golden and bad dice', () => {
  for (const [type, nextDice, dice] of [['golden-dice', 'golden', [4, 5]], ['bad-dice', 'bad', [1, 3]]]) {
    it(`${type} wait for the next roll of the player, and are spent with it`, () => {
      const found = land(start({ type })).match;
      assert.deepEqual(found.players.map((player) => player.nextDice), [nextDice, null]);
      const rivalPlayed = play(found, [1, 2], [0, 3]).match;
      assert.equal(rivalPlayed.players[0].nextDice, nextDice);
      const { match, events } = startRoll(rivalPlayed, dice);
      assert.equal(match.players[0].nextDice, null);
      assert.deepEqual(listEvents(events, 'dice-spent'), [{ type: 'dice-spent', player: 0, dice: nextDice }]);
    });
  }

  it('are spent by a single try to leave jail', () => {
    const match = setUp([[JAIL, JAIL], AWAY]);
    match.players[0].nextDice = 'bad';
    const result = startRoll(match, [1, 2]);
    assert.deepEqual([result.match.turn, result.match.jailTries, result.match.players[0].nextDice], [0, 1, null]);
  });

  it('wait while the player rolls a single die', () => {
    const match = setUp([[71, 70], AWAY]);
    match.players[0].nextDice = 'golden';
    const { match: after, events } = startRoll(match, [2]);
    assert.equal(after.players[0].nextDice, 'golden');
    assert.equal(listEvents(events, 'dice-spent').length, 0);
  });
});

describe('a swap', () => {
  const swap = (rivals, from = 3) => {
    const { match, events } = play(setUp([[from, 50], rivals], { effects: { [from + 7]: { type: 'swap' } } }), [3, 4], [0, 7]);
    return { red: readProgress(match, 0)[0], yellow: readProgress(match, 1), swaps: listEvents(events, 'swap'), captures: listEvents(events, 'capture') };
  };

  it('is with the rival pawn furthest ahead', () => {
    const { red, yellow, swaps } = swap([findYellowProgress(20), findYellowProgress(26)]);
    assert.deepEqual([red, yellow], [26, [findYellowProgress(20), findYellowProgress(10)]]);
    assert.deepEqual(swaps, [{ type: 'swap', player: 0, pawn: 0, to: 26, rival: { player: 1, pawn: 1, to: findYellowProgress(10) } }]);
  });

  it('captures nobody', () => {
    const { red, yellow, captures } = swap([findYellowProgress(26), findYellowProgress(26)]);
    assert.deepEqual([red, yellow, captures], [26, [findYellowProgress(10), findYellowProgress(26)], []]);
  });

  for (const [reason, rivals, from] of [
    ['the rivals are behind', [findYellowProgress(5), JAIL]],
    ['the rivals are on a safe square or an exit', [findYellowProgress(24), findYellowProgress(17)]],
    ['the rivals are in their lane or in the star', [66, 71]],
    ['the square of the rival is past the lane of the pawn', [findYellowProgress(65), JAIL]],
    ['the square of the pawn is past the lane of the rival', [findYellowProgress(40), JAIL], 24],
  ]) {
    it(`does nothing when ${reason}`, () => {
      const { red, yellow, swaps } = swap(rivals, from);
      assert.deepEqual([red, yellow, swaps], [(from ?? 3) + 7, rivals, []]);
    });
  }
});

describe('a frozen pawn', () => {
  const freeze = (match) => {
    match.players[0].pawns[0].freeze = 'this-turn';
    return match;
  };
  const listMovable = (match) => listMovablePawns(match).map(({ pawn }) => pawn);

  it('cannot move during the next turn of its player, and then it can', () => {
    let { match } = land(start({ type: 'freeze' }));
    match = play(match, [1, 2], [0, 3]).match;
    const roll = startRoll(match, [1, 2]);
    assert.deepEqual(listMovable(roll.match), [1]);
    const { match: after, events } = playMove(roll.match, { pawn: 1, value: 3 });
    assert.deepEqual(listEvents(events, 'thaw'), [{ type: 'thaw', player: 0, pawn: 0 }]);
    match = play(after, [1, 2], [0, 3]).match;
    assert.deepEqual(listMovable(startRoll(match, [1, 2]).match), [0, 1]);
  });

  it('can still move in an extra roll of the same turn', () => {
    const { match } = play(setUp([[6, 30], AWAY], { effects: { 10: { type: 'freeze' } } }), [2, 2], [0, 4]);
    assert.deepEqual(listMovable(startRoll(match, [1, 2]).match), [0, 1]);
  });

  it('stays frozen through every roll of that turn', () => {
    const { match } = play(freeze(setUp([[3, 30], AWAY])), [2, 2], [1, 4]);
    assert.deepEqual(listMovable(startRoll(match, [1, 2]).match), [1]);
  });

  it('makes the turn pass when it is the only one that could move', () => {
    const { match, events } = startRoll(freeze(setUp([[3, 71], AWAY])), [1, 2]);
    assert.deepEqual([match.turn, readProgress(match, 0)], [1, [3, 71]]);
    assert.equal(listEvents(events, 'no-move').length, 1);
    assert.equal(match.players[0].pawns[0].freeze, null);
  });

  it('does not wait three tries with the others in jail', () => {
    assert.equal(startRoll(freeze(setUp([[3, JAIL], AWAY])), [1, 2]).match.turn, 1);
  });

  it('never counts for soplo', () => {
    const { match, events } = play(freeze({ ...setUp([[3, 20], [findYellowProgress(6), 40]]), hasSoplo: true }), [1, 2], [1, 3]);
    assert.equal(listEvents(events, 'soplo').length, 0);
    assert.deepEqual(readProgress(match, 0), [3, 23]);
  });

  it('can be captured, and leaves the ice behind', () => {
    const { match } = play({ ...freeze(setUp([[13, 30], [findYellowProgress(10), 41]])), turn: 1 }, [1, 2], [0, 3]);
    assert.deepEqual([match.players[0].pawns[0].progress, match.players[0].pawns[0].freeze], [JAIL, null]);
  });

  it('waits for a turn that is really played when its player sleeps', () => {
    const match = freeze(setUp([[3, 30], AWAY], { turn: 1 }));
    match.players[0].isAsleep = true;
    const after = play(match, [1, 2], [0, 3]).match;
    assert.deepEqual([after.turn, after.players[0].pawns[0].freeze], [1, 'this-turn']);
  });
});

describe('the shield', () => {
  for (const type of ['mine', 'sleep', 'freeze', 'bad-dice', 'exit', 'jail']) {
    it(`saves once from the ${type} debuff, which is used up`, () => {
      const { match, events } = land(giveShield(start({ type, distance: 3 }), 0, 0));
      assert.deepEqual(readProgress(match, 0), [10, 30]);
      assert.deepEqual([match.players[0].pawns[0].hasShield, match.players[0].isAsleep, match.effects], [false, false, {}]);
      assert.deepEqual([match.players[0].nextDice, match.players[0].pawns[0].freeze ?? null], [null, null]);
      assert.equal(listEvents(events, 'shield-used')[0].against, type);
    });
  }

  it('is kept through a buff, and a second one adds nothing', () => {
    const { match } = land(giveShield(start({ type: 'shield' }), 0, 0));
    assert.equal(match.players[0].pawns[0].hasShield, true);
  });

  it('stops one capture: both stay, with no extra roll', () => {
    const result = land(giveShield(setUp([[3, 30], [findYellowProgress(10), 40]]), 1, 0));
    assert.deepEqual(readProgress(result.match, 1), [findYellowProgress(10), 40]);
    assert.equal(result.match.players[1].pawns[0].hasShield, false);
    assert.equal(result.match.turn, 1);
    assert.equal(listEvents(result.events, 'capture').length, 0);
    assert.deepEqual(listEvents(result.events, 'shield-used'), [{ type: 'shield-used', player: 1, pawn: 0, against: 'capture' }]);
  });

  it('leaves the other opponents on the square to be captured', () => {
    const match = giveShield(setUp([[3, 30], [findYellowProgress(10), findYellowProgress(10)]]), 1, 0);
    assert.deepEqual(readProgress(land(match).match, 1), [findYellowProgress(10), JAIL]);
  });
});
