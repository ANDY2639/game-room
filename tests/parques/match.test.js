import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { getBoard, getTrackPosition, isWhiteSquare, JAIL } from '../../www/games/parques/src/board.js';
import { BUFFS, DEBUFFS, EFFECT_TYPES } from '../../www/games/parques/src/effects.js';
import { countDice, createMatch, createRematch, rollDice } from '../../www/games/parques/src/match.js';
import { getDefaultColors } from '../../www/games/parques/src/seat-colors.js';
import { createPlayers, createRandom, setUp } from './table.js';

const createNewMatch = (count, extra = {}, random = createRandom(7)) => createMatch(
  { players: createPlayers(count), pawnCount: 4, hasSoplo: false, hasEffects: false, disabledEffects: [], ...extra }, random,
);
const countByType = (effects) => Object.fromEntries(EFFECT_TYPES.map((type) => [type, Object.values(effects).filter((effect) => effect.type === type).length]));

describe('a new match', () => {
  it('starts with every pawn in jail and the first player to roll', () => {
    const match = createNewMatch(3, { pawnCount: 2 });
    assert.deepEqual(match.players.map(({ pawns }) => pawns.map(({ progress }) => progress)), [[JAIL, JAIL], [JAIL, JAIL], [JAIL, JAIL]]);
    assert.deepEqual([match.turn, match.winner, match.roll], [0, null, null]);
    assert.deepEqual(match.effects, {});
  });

  it('gives each number of players its colours', () => {
    assert.deepEqual([2, 3, 4, 5, 6].map(getDefaultColors), [
      ['red', 'yellow'], ['red', 'yellow', 'blue'], ['red', 'green', 'yellow', 'blue'],
      ['red', 'blue', 'orange', 'purple', 'yellow'], ['red', 'green', 'blue', 'orange', 'purple', 'yellow'],
    ]);
  });

  it('plays up to four on the board for four and five or six on the board for six', () => {
    assert.deepEqual([2, 4].map((count) => getBoard(count).trackLength), [68, 68]);
    assert.deepEqual([5, 6].map((count) => getBoard(count).trackLength), [102, 102]);
    assert.deepEqual([getBoard(4).starProgress, getBoard(6).starProgress], [71, 105]);
    assert.deepEqual([getBoard(4).lastTrackProgress, getBoard(6).lastTrackProgress], [63, 97]);
    assert.deepEqual(getBoard(6).armColors, ['red', 'green', 'blue', 'orange', 'purple', 'yellow']);
    assert.equal(getTrackPosition(getBoard(4), 'yellow', 40), 6);
    assert.equal(getTrackPosition(getBoard(4), 'red', 64), null);
    assert.equal(getTrackPosition(getBoard(4), 'red', JAIL), null);
  });

  it('refuses fewer than 2 or more than 6 players, other pawn counts and repeated colours', () => {
    assert.throws(() => createNewMatch(2, { players: createPlayers(2).slice(1) }), RangeError);
    assert.throws(() => createNewMatch(2, { players: [...createPlayers(6), createPlayers(2)[0]] }), RangeError);
    assert.throws(() => createNewMatch(2, { pawnCount: 5 }), RangeError);
    assert.throws(() => createNewMatch(2, { players: [createPlayers(2)[0], createPlayers(2)[0]] }), RangeError);
    assert.throws(() => createNewMatch(2, { players: [createPlayers(2)[0], { ...createPlayers(2)[1], color: 'purple' }] }), RangeError);
  });
});

const ONE_OF_EACH = Object.fromEntries([
  'shield', 'booster', 'extra-roll', 'golden-dice', 'swap', 'rocket', 'mine', 'sleep', 'freeze', 'bad-dice', 'exit', 'jail',
].map((type) => [type, 1]));

describe('hidden buffs and debuffs', () => {
  it('are six and six', () => assert.deepEqual([BUFFS.length, DEBUFFS.length], [6, 6]));

  const createMatches = (count, extra) => Array.from({ length: 100 }, (_, seed) => createNewMatch(count, { hasEffects: true, ...extra }, createRandom(seed + 1)));

  it('hides the number of each one that the board takes', () => {
    createMatches(4).forEach(({ effects }) => assert.deepEqual(countByType(effects), ONE_OF_EACH));
    createMatches(6).forEach(({ effects }) => assert.deepEqual(countByType(effects), { ...ONE_OF_EACH, shield: 2, booster: 2, 'extra-roll': 2, mine: 2, sleep: 2 }));
  });

  it('leaves out the ones turned off', () => {
    const [{ effects }] = createMatches(4, { disabledEffects: ['mine', 'jail'] });
    assert.deepEqual(countByType(effects), { ...ONE_OF_EACH, mine: 0, jail: 0 });
  });

  it('only hides them on white squares, and a mine or booster never leads to another one', () => {
    [...createMatches(4), ...createMatches(6)].forEach(({ effects, players }) => {
      const { trackLength } = getBoard(players.length);
      Object.entries(effects).forEach(([position, { type, distance }]) => {
        assert.ok(isWhiteSquare(Number(position)) && Number(position) < trackLength);
        if (type !== 'mine' && type !== 'booster') return assert.equal(distance, undefined);
        assert.ok(distance >= 2 && distance <= 6);
        const target = (Number(position) + (type === 'mine' ? -distance : distance) + trackLength) % trackLength;
        assert.equal(effects[target], undefined);
      });
    });
  });

  it('gives mines and boosters every number from 2 to 6 at random', () => {
    const distances = new Set(createMatches(4).flatMap(({ effects }) => Object.values(effects).map(({ distance }) => distance).filter(Boolean)));
    assert.deepEqual([...distances].sort(), [2, 3, 4, 5, 6]);
  });
});

describe('dice', () => {
  it('are two, from 1 to 6', () => {
    const match = createNewMatch(2);
    assert.equal(countDice(match), 2);
    assert.deepEqual(rollDice(match, () => 0), [1, 1]);
    assert.deepEqual(rollDice(match, () => 0.999), [6, 6]);
  });

  it('are one when the only pawn left needs exactly 1', () => {
    assert.equal(countDice(setUp([[71, 70], [0, 0]])), 1);
    assert.deepEqual(rollDice(setUp([[71, 70], [0, 0]]), () => 0), [1]);
  });

  it('are still two with two pawns needing 1, or one pawn needing more', () => {
    assert.equal(countDice(setUp([[70, 70], [0, 0]])), 2);
    assert.equal(countDice(setUp([[71, 69], [0, 0]])), 2);
    assert.equal(countDice(setUp([[JAIL, 70], [0, 0]])), 2);
  });
});

describe('golden and bad dice', () => {
  const RANDOMS = Array.from({ length: 200 }, (_, seed) => createRandom((seed + 1) * 7919));
  const setUpDice = (nextDice, progress = [[3, 4], [5, 6]]) => {
    const match = setUp(progress);
    return { ...match, players: match.players.with(0, { ...match.players[0], nextDice }) };
  };
  const listRolls = (match) => RANDOMS.map((random) => rollDice(match, random));

  it('golden ones are 4, 5 or 6, doubles too', () => {
    const rolls = listRolls(setUpDice('golden'));
    assert.deepEqual([...new Set(rolls.flat())].sort(), [4, 5, 6]);
    assert.ok(rolls.some(([first, second]) => first === second));
  });

  it('bad ones are 1, 2 or 3, and never a double', () => {
    const rolls = listRolls(setUpDice('bad'));
    assert.equal(new Set(rolls.map((dice) => dice.join())).size, 6);
    assert.deepEqual([...new Set(rolls.flat())].sort(), [1, 2, 3]);
    assert.ok(rolls.every(([first, second]) => first !== second));
  });

  it('wait while the player rolls a single die', () => {
    for (const nextDice of ['golden', 'bad']) {
      const rolls = listRolls(setUpDice(nextDice, [[71, 70], [5, 6]]));
      assert.deepEqual([...new Set(rolls.flat())].sort(), [1, 2, 3, 4, 5, 6]);
    }
  });
});

// The exit of each player is further along the track, the way the pawns move, than the one before.
function assertPassesAnticlockwise(players) {
  const board = getBoard(players.length);
  const [first] = players;
  const start = getTrackPosition(board, first.color, 0);
  const distances = players.map(({ color }) => (getTrackPosition(board, color, 0) - start + board.trackLength) % board.trackLength);
  distances.slice(1).forEach((distance, index) => assert.ok(distance > distances[index], JSON.stringify(distances)));
}

describe('turns', () => {
  it('pass from corner to corner the same way the pawns move, for any number of players', () => {
    for (const count of [2, 3, 4, 5, 6]) assertPassesAnticlockwise(createNewMatch(count).players);
  });
});

describe('rematch', () => {
  const createFinishedMatch = () => ({ ...createNewMatch(6, { pawnCount: 3, hasSoplo: true, hasEffects: true, disabledEffects: ['sleep'] }), winner: 2 });

  it('keeps the players and settings, with everyone back in jail', () => {
    const match = createRematch(createFinishedMatch(), [], createRandom(3));
    assert.deepEqual(match.players.map(({ name, color }) => [name, color]), createFinishedMatch().players.map(({ name, color }) => [name, color]));
    assert.deepEqual([match.pawnCount, match.hasSoplo, match.hasEffects, match.disabledEffects, match.winner], [3, true, true, ['sleep'], null]);
    assert.ok(match.players.every(({ pawns }) => pawns.every(({ progress }) => progress === JAIL)));
  });

  it('drops whoever leaves and follows the new number of players', () => {
    const match = createRematch(createFinishedMatch(), [0, 1, 2], createRandom(3));
    assert.deepEqual(match.players.map(({ name }) => name).sort(), ['P3', 'P4', 'P5']);
    assert.equal(match.players.find(({ name }) => name === 'P5').color, 'yellow');
    assertPassesAnticlockwise(match.players);
  });

  it('keeps the colours that fit on the new board', () => {
    const match = createRematch({ ...createNewMatch(4), winner: 0 }, [0], createRandom(3));
    assert.deepEqual(match.players.map(({ color }) => color), ['green', 'yellow', 'blue']);
  });

  it('puts a match saved with another order of turns in the order of the board', () => {
    const old = createNewMatch(4, { players: ['red', 'blue', 'yellow', 'green'].map((color) => ({ color, name: color, isMachine: false })) });
    const match = createRematch({ ...old, winner: 0 }, [], createRandom(3));
    assert.deepEqual(match.players.map(({ name, color }) => [name, color]), ['red', 'green', 'yellow', 'blue'].map((color) => [color, color]));
  });

  it('cannot go below two players', () => {
    assert.throws(() => createRematch(createFinishedMatch(), [0, 1, 2, 3, 4], createRandom(3)), RangeError);
  });
});
