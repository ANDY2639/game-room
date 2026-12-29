import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { COLORS, cellAt, createGame, GOAL, JUMPS, MAX_PLAYERS, playTurn, standings, turnCall, walk } from '../../www/games/snakes-and-ladders/src/rules.js';

const game = (positions, extra = {}) => {
  const match = createGame(positions.map((_, i) => ({ name: `J${i + 1}` })));
  return { ...match, ...extra, players: match.players.map((p, i) => ({ ...p, pos: positions[i] })) };
};

describe('rules', () => {
  it('accepts 2 to 6 players, all at the start', () => {
    for (const n of [2, 3, 4, 5, 6]) assert.deepEqual(createGame(Array(n).fill({ name: 'x' })).players.map((p) => p.pos), Array(n).fill(0));
    for (const n of [0, 1, 7]) assert.throws(() => createGame(Array(n).fill({ name: 'x' })), RangeError);
  });

  it('goes in a zigzag from 1 to 100', () => {
    assert.deepEqual(cellAt(1), { col: 0, row: 0 });
    assert.deepEqual(cellAt(10), { col: 9, row: 0 });
    assert.deepEqual(cellAt(11), { col: 9, row: 1 });
    assert.deepEqual(cellAt(100), { col: 0, row: 9 });
  });

  it('never chains one jump with another, nor touches the goal', () => {
    for (const [from, to] of Object.entries(JUMPS)) {
      assert.ok(!(to in JUMPS));
      assert.ok(+from > 1 && +from < GOAL && to >= 1 && to < GOAL && +from !== to);
    }
  });

  it('moves cell by cell and passes the turn', () => {
    const result = playTurn(game([0, 0]), 3);
    assert.deepEqual(result.steps, [1, 2, 3]);
    assert.equal(result.game.players[0].pos, 3);
    assert.equal(result.game.turn, 1);
  });

  it('goes up the ladder and down the snake', () => {
    const up = playTurn(game([1, 0]), 3);
    assert.deepEqual(up.jump, { from: 4, to: 25, kind: 'ladder' });
    assert.equal(up.game.players[0].pos, 25);
    const down = playTurn(game([95, 0]), 4);
    assert.deepEqual(down.jump, { from: 99, to: 41, kind: 'snake' });
    assert.equal(down.game.players[0].pos, 41);
  });

  it('bounces back past 100', () => assert.deepEqual(walk(98, 5), [99, 100, 99, 98, 97]));

  it('is won only with the exact number, and then nobody plays any more', () => {
    const result = playTurn(game([97, 0]), 3);
    assert.equal(result.game.winner, 0);
    assert.throws(() => playTurn(result.game, 1), /already over/);
  });

  it('repeats the turn with a six only if the rule is on', () => {
    assert.equal(playTurn(game([0, 0], { sixAgain: true }), 6).game.turn, 0);
    assert.equal(playTurn(game([0, 0], { sixAgain: false }), 6).game.turn, 1);
  });

  it('returns the turn to the first player without changing the match it was given', () => {
    const match = game([0, 0, 0], { turn: 2 });
    assert.equal(playTurn(match, 1).game.turn, 0);
    assert.equal(match.players[2].pos, 0);
  });

  it('rejects impossible dice', () => {
    for (const die of [0, 7, 1.5]) assert.throws(() => playTurn(game([0, 0]), die), RangeError);
  });

  it('does not let anyone throw twice in a row without a 6', () => {
    const first = playTurn(game([0, 0]), 3).game;
    const second = playTurn(first, 2).game;
    assert.deepEqual(second.players.map((p) => p.pos), [3, 2]);
  });

  it('announces who starts, who goes next and who repeats', () => {
    assert.deepEqual(turnCall(game([0, 0])), { label: 'Empieza', name: 'J1' });
    assert.deepEqual(turnCall(playTurn(game([0, 0]), 3).game), { label: 'Sigue', name: 'J2' });
    const six = playTurn(game([0, 0], { sixAgain: true }), 6);
    assert.deepEqual(turnCall(six.game, six.again), { label: 'Sacó 6 y repite', name: 'J1' });
  });

  it('gives every player a different colour', () => {
    assert.equal(new Set(COLORS).size, COLORS.length);
    assert.ok(COLORS.length >= MAX_PLAYERS);
  });

  it('ranks the furthest ahead first and the furthest behind last', () => {
    assert.deepEqual(standings(game([32, 50, 27]).players), [1, 0, 2]);
    assert.deepEqual(standings(game([32, 50, 81]).players), [2, 1, 0]);
  });

  it('keeps the playing order between players on the same cell', () => assert.deepEqual(standings(game([0, 9, 0, 9]).players), [1, 3, 0, 2]));

  it('uses the ladders and snakes of the match', () => {
    const match = { ...createGame([{}, {}], { jumps: { 3: 50 } }) };
    assert.equal(playTurn(match, 3).game.players[0].pos, 50);
    assert.equal(playTurn(match, 4).game.players[0].pos, 4);
  });

  it('asks to change the board when every second round closes, and not before', () => {
    let match = createGame([{}, {}], { jumps: {}, reshuffleEvery: 2 });
    const asks = Array.from({ length: 8 }, () => { const result = playTurn(match, 1); match = result.game; return result.reshuffle; });
    assert.deepEqual(asks, [false, false, false, true, false, false, false, true]);
  });

  it('never changes the board when no change is planned', () => {
    let match = createGame([{}, {}], { jumps: {} });
    for (let i = 0; i < 12; i++) { const result = playTurn(match, 1); match = result.game; assert.equal(result.reshuffle, false); }
  });
});
