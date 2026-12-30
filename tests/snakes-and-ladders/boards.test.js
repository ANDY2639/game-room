import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { generateBoard, LEVELS, randomFrom } from '../../www/games/snakes-and-ladders/src/boards.js';
import { cellAt, createGame, GOAL, playTurn } from '../../www/games/snakes-and-ladders/src/rules.js';

const SEEDS = Array.from({ length: 150 }, (_, i) => i * 7919 + 1);
const everyBoard = (check) => Object.keys(LEVELS).forEach((level) => SEEDS.forEach((seed) => check(generateBoard(level, seed), LEVELS[level])));
const entries = (jumps) => Object.entries(jumps).map(([from, to]) => [+from, to]);
const span = ([from, to]) => { const a = cellAt(from), b = cellAt(to); return { rows: Math.abs(a.row - b.row), side: Math.abs(a.col - b.col) }; };

describe('boards', () => {
  it('brings the exact number of ladders and snakes of each level', () => everyBoard((jumps, level) => {
    assert.equal(entries(jumps).filter(([a, b]) => b > a).length, level.ladders.count);
    assert.equal(entries(jumps).filter(([a, b]) => b < a).length, level.snakes.count);
  }));

  it('never repeats an end, nor touches the start or the goal, nor stays in one row', () => everyBoard((jumps) => {
    const ends = entries(jumps).flat();
    assert.equal(new Set(ends).size, ends.length);
    assert.ok(ends.every((n) => n > 1 && n < GOAL));
    assert.ok(entries(jumps).every(([a, b]) => cellAt(a).row !== cellAt(b).row));
  }));

  it('never has three snake heads in a row', () => everyBoard((jumps) => {
    const heads = new Set(entries(jumps).filter(([a, b]) => b < a).map(([a]) => a));
    for (const n of heads) assert.ok(!(heads.has(n + 1) && heads.has(n + 2)));
  }));

  it('gives the same board for the same seed, and another one for another seed', () => {
    assert.deepEqual(generateBoard('normal', 5), generateBoard('normal', 5));
    assert.notDeepEqual(generateBoard('normal', 5), generateBoard('normal', 6));
  });

  it('puts nothing on top of the pawns when it changes', () => SEEDS.forEach((seed) => {
    const pawns = [12, 34, 56, 78, 87, 95];
    assert.ok(entries(generateBoard('hard', seed, pawns)).flat().every((n) => !pawns.includes(n)));
  }));

  it('makes each level really longer than the one before', () => {
    const averageThrows = (level) => {
      const random = randomFrom(42);
      let throws = 0;
      for (const seed of SEEDS) for (let i = 0; i < 10; i++) {
        let game = { ...createGame([{}, {}], { jumps: generateBoard(level, seed) }) };
        while (game.winner === null) { game = playTurn(game, 1 + Math.floor(random() * 6)).game; throws++; }
      }
      return throws / SEEDS.length / 10;
    };
    const [easy, normal, hard] = ['easy', 'normal', 'hard'].map(averageThrows);
    assert.ok(hard < 150, 'the hard level must not take forever');
    assert.ok(easy * 1.15 < normal && normal * 1.15 < hard);
  });

  it('always has a snake at 99, and its tail changes from board to board', () => {
    everyBoard((jumps) => assert.ok(jumps[99] < 99));
    for (const level of Object.keys(LEVELS)) assert.ok(new Set(SEEDS.map((seed) => generateBoard(level, seed)[99])).size > 5);
  });

  it('makes the snake at 99 a long one: five rows or more', () => everyBoard((jumps) => {
    assert.ok(span([99, jumps[99]]).rows >= 5, `99 only goes down to ${jumps[99]}`);
  }));

  it('does not repeat the tail of 99 when asked to avoid the last one, even with a pawn saved at 99', () => SEEDS.forEach((seed) => {
    const tail = generateBoard('normal', seed)[99];
    const next = generateBoard('normal', seed, [99, tail])[99];
    assert.ok(next < 99 && next !== tail);
  }));

  it('has only ladders that are diagonal, well inclined', () => everyBoard((jumps) => {
    for (const ladder of entries(jumps).filter(([a, b]) => b > a)) {
      const { rows, side } = span(ladder);
      assert.ok(side >= 1 && side >= rows / 2, `${ladder} is almost vertical`);
    }
  }));

  it('has only long snakes: they go down at least three rows', () => everyBoard((jumps) => {
    for (const snake of entries(jumps).filter(([a, b]) => b < a)) assert.ok(span(snake).rows >= 3, `${snake} is too short`);
  }));

  it('leaves cell 91 free, because the special buff arrives there', () => everyBoard((jumps) => assert.ok(!entries(jumps).flat().includes(91))));
});
