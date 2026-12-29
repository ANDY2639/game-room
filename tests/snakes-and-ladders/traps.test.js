import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { generateBoard } from '../../www/games/snakes-and-ladders/src/boards.js';
import { createGame, GOAL, playTurn } from '../../www/games/snakes-and-ladders/src/rules.js';
import { generateTraps, TRAP_RANGES } from '../../www/games/snakes-and-ladders/src/traps.js';
import { trapMessage } from '../../www/games/snakes-and-ladders/src/wording.js';

const SEEDS = Array.from({ length: 200 }, (_, i) => i * 7919 + 1);
const boards = SEEDS.flatMap((seed) => ['easy', 'normal', 'hard'].map((level) => [generateBoard(level, seed), seed, level]));
const countOf = (traps, ...types) => Object.values(traps).filter((trap) => types.includes(trap.type)).length;
const check = (jumps, traps, level) => {
  const ends = new Set(Object.entries(jumps).flatMap(([a, b]) => [+a, b]));
  assert.equal(countOf(traps, 'bonus', 'rocket', 'bubble'), 10, 'ten buffs');
  assert.equal(countOf(traps, 'bubble'), 2, 'two of them are bubbles');
  assert.equal(countOf(traps, 'back', 'sleep', 'reset'), 15, 'fifteen debuffs');
  assert.equal(countOf(traps, 'rocket'), 1);
  assert.equal(countOf(traps, 'reset'), 1);
  for (const [key, { type, to }] of Object.entries(traps)) {
    const cell = +key;
    assert.ok(!ends.has(cell) && cell > 1 && cell < GOAL, 'not on the ends of ladders or snakes, the start or the goal');
    assert.ok(!(to in traps) || type === 'sleep' || type === 'bubble', 'does not lead to another trap');
    if (type === 'sleep' || type === 'bubble') assert.equal(to, cell);
    if (type === 'rocket') assert.ok(to === 91 && cell < 91);
    if (type === 'reset') assert.equal(to, 1);
    if (!(type in TRAP_RANGES[level])) continue;
    assert.ok(to >= 1 && to < GOAL && (type === 'bonus' ? to > cell : to < cell));
    const [min, max] = TRAP_RANGES[level][type], distance = Math.abs(to - cell);
    assert.ok(distance >= min && distance <= max);
  }
};
const play = (traps, die, extra = {}, players = [{}, {}]) => playTurn({ ...createGame(players, { jumps: {}, traps }), ...extra }, die);
const shielded = [{ pos: 0, shield: true }, { pos: 0 }];

describe('buffs and debuffs', () => {
  it('are fifteen debuffs and ten buffs, one special of each, away from ladders and snakes', () => boards.forEach(([jumps, seed, level]) => check(jumps, generateTraps(jumps, seed, level), level)));

  it('hide somewhere else with each seed', () => assert.notDeepEqual(generateTraps({}, 1, 'normal'), generateTraps({}, 2, 'normal')));

  it('are used up: whoever lands on that cell later finds nothing', () => {
    const traps = { 4: { type: 'back', to: 2 }, 9: { type: 'bonus', to: 12 } };
    const first = play(traps, 4);
    assert.equal(first.trap.type, 'back');
    assert.deepEqual(first.game.traps, { 9: traps[9] });
    const second = playTurn(first.game, 4);
    assert.equal(second.trap, null);
    assert.equal(second.game.players[1].pos, 4);
    assert.ok(4 in traps, 'the previous match is untouched');
  });

  it('are avoided by ladders and snakes when the board changes', () => boards.forEach(([jumps, seed, level]) => {
    const traps = generateTraps(jumps, seed, level), pawns = [8, 33, 47, 61, 72, 90];
    const next = generateBoard(level, seed + 1, [...pawns, jumps[99], ...Object.keys(traps).map(Number)]);
    const ends = Object.entries(next).flatMap(([a, b]) => [+a, b]);
    assert.ok(next[99]);
    assert.ok(ends.every((cell) => !(cell in traps)));
  }));

  it('move the pawn only if it lands right there', () => {
    const traps = { 4: { type: 'bonus', to: 7 }, 5: { type: 'back', to: 2 } };
    const up = play(traps, 4);
    assert.deepEqual(up.trap, { cell: 4, type: 'bonus', to: 7 });
    assert.equal(up.game.players[0].pos, 7);
    assert.equal(play(traps, 5).game.players[0].pos, 2);
    assert.equal(play(traps, 6).trap, null);
  });

  it('also slide down when a buff leaves the pawn on a snake head', () => {
    const result = playTurn({ ...createGame([{ }, {}], { jumps: { 90: 40 }, traps: { 87: { type: 'bonus', to: 90 } } }), players: [{ pos: 85 }, { pos: 0 }] }, 2);
    assert.equal(result.trap.to, 90);
    assert.deepEqual(result.jump, { from: 90, to: 40, kind: 'snake' });
    assert.equal(result.game.players[0].pos, 40);
  });

  it('also climb when a trap leaves the pawn at the foot of a ladder', () => {
    const result = play({ 5: { type: 'back', to: 3 } }, 5, { jumps: { 3: 60 } });
    assert.equal(result.game.players[0].pos, 60);
  });

  it('make whoever falls asleep lose the next turn, only once', () => {
    const slept = play({ 2: { type: 'sleep', to: 2 } }, 2).game;
    assert.equal(slept.turn, 1);
    const next = playTurn(slept, 1);
    assert.deepEqual(next.skipped, [0]);
    assert.equal(next.game.turn, 1);
    const after = playTurn(next.game, 1);
    assert.deepEqual(after.skipped, []);
    assert.equal(after.game.turn, 0);
  });

  it('take away the repeated turn from whoever falls asleep with a 6', () => {
    const result = play({ 6: { type: 'sleep', to: 6 } }, 6);
    assert.equal(result.again, false);
    assert.equal(result.game.turn, 1);
    assert.equal(playTurn(result.game, 1).game.turn, 0);
  });

  it('keep the count of rounds right even if someone loses a turn', () => {
    let match = createGame([{}, {}], { jumps: {}, traps: { 2: { type: 'sleep', to: 2 } }, reshuffleEvery: 2 });
    const asks = [2, 1, 1].map((die) => { const result = playTurn(match, die); match = result.game; return result.reshuffle; });
    assert.deepEqual(asks, [false, false, true]);
  });

  it('move varied distances, up to ten cells or more', () => {
    const distances = new Set(boards.flatMap(([jumps, seed, level]) => Object.entries(generateTraps(jumps, seed, level))
      .filter(([, { type }]) => type === 'bonus' || type === 'back').map(([cell, { to }]) => Math.abs(to - cell))));
    assert.ok(distances.size >= 10 && Math.max(...distances) >= 10);
  });

  it('take the special buff up to 91 and the special debuff back to 1', () => {
    assert.equal(play({ 4: { type: 'rocket', to: 91 } }, 4).game.players[0].pos, 91);
    assert.equal(play({ 4: { type: 'reset', to: 1 } }, 4).game.players[0].pos, 1);
    assert.equal(trapMessage({ cell: 4, type: 'rocket', to: 91 }).effect, 'Subes hasta la casilla 91');
    assert.equal(trapMessage({ cell: 80, type: 'reset', to: 1 }).effect, 'Vuelves a la casilla 1');
  });

  it('explain on the sign what it was and what happened', () => {
    assert.deepEqual(trapMessage({ cell: 10, type: 'bonus', to: 13 }), { title: '¡Buff!', cause: 'Caíste en un buff', effect: 'Te regala 3 casillas más' });
    assert.deepEqual(trapMessage({ cell: 10, type: 'back', to: 9 }), { title: '¡Debuff!', cause: 'Caíste en un debuff', effect: 'Retrocedes 1 casilla' });
    assert.equal(trapMessage({ cell: 10, type: 'sleep', to: 10 }).effect, 'Pierdes tu próximo turno');
  });

  it('give the bubble to whoever finds it, without moving them', () => {
    const result = play({ 4: { type: 'bubble', to: 4 } }, 4);
    assert.equal(result.game.players[0].pos, 4);
    assert.equal(result.game.players[0].shield, true);
    assert.equal(result.game.players[1].shield, false, 'only protects whoever found it');
  });

  it('are blocked by the bubble, any debuff but only once, and the debuff is used up too', () => {
    for (const [type, to] of [['back', 1], ['sleep', 4], ['reset', 1]]) {
      const result = play({ 4: { type, to } }, 4, { players: shielded });
      assert.equal(result.blocked, true);
      assert.equal(result.game.players[0].pos, 4, 'does not move');
      assert.equal(result.game.players[0].asleep, false, 'does not lose the turn');
      assert.equal(result.game.players[0].shield, false, 'the bubble bursts');
      assert.deepEqual(result.game.traps, {});
    }
  });

  it('keep the repeated turn of a 6 when the bubble blocks the sleep', () => {
    assert.equal(play({ 6: { type: 'sleep', to: 6 } }, 6, { players: shielded }).again, true);
  });

  it('do not use up the bubble with buffs, ladders or snakes', () => {
    const bonus = play({ 4: { type: 'bonus', to: 9 } }, 4, { players: shielded });
    assert.ok(bonus.game.players[0].pos === 9 && bonus.game.players[0].shield && !bonus.blocked);
    const snake = play({}, 4, { players: shielded, jumps: { 4: 2 } });
    assert.ok(snake.game.players[0].pos === 2 && snake.game.players[0].shield);
  });

  it('explain on the sign what the bubble is for', () => {
    assert.deepEqual(trapMessage({ cell: 4, type: 'bubble', to: 4 }), { title: '¡Burbuja!', cause: 'Caíste en un buff protector', effect: 'Te salva del próximo debuff' });
  });

  it('stay off the board when their type is off, and the others stay the same', () => {
    const traps = generateTraps({}, 3, 'normal', ['bubble', 'reset']);
    assert.equal(countOf(traps, 'bubble', 'reset'), 0);
    assert.equal(countOf(traps, 'bonus', 'rocket'), 8);
    assert.equal(countOf(traps, 'back', 'sleep'), 14);
  });
});
