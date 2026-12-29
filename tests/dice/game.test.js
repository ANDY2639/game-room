import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { createGame } from '../../www/games/dice/src/game.js';

const four = { kind: 'd6', value: 4 };
const five = { kind: 'd6', value: 5 };

describe('dice game', () => {
  let game, calls, landing, saved, view;

  const start = (loaded = {}) => {
    calls = [];
    const note = (name) => (...values) => { calls.push([name, ...values]); };
    game = createGame({
      storage: { load: () => ({ dice: [five], isMuted: false, history: [], ...loaded }), save: (state) => { saved = state; } },
      stage: { showDice: note('showDice'), highlight: note('highlight'), throwDice: (kinds) => { calls.push(['throwDice', kinds]); return new Promise((resolve) => { landing = resolve; }); } },
      sounds: { setMuted: note('setMuted'), playDouble: note('playDouble') },
      celebration: { start: note('cheer'), stop: note('stopCheer') },
      screen: { update: (state) => { view = state; } },
      random: () => 0,
    });
  };
  const names = () => calls.map(([name]) => name);
  const throwAndLand = async (dice) => {
    const isOver = game.throwDice();
    landing(dice);
    await isOver;
  };

  beforeEach(() => start());

  it('opens with the saved dice on the tray and no result yet', () => {
    assert.deepEqual(calls, [['setMuted', false], ['showDice', [five]]]);
    assert.equal(view.hasResult, false);
  });

  it('shows the numbers the dice landed on, and remembers them', async () => {
    await throwAndLand([four]);
    assert.deepEqual([view.dice, view.hasResult, view.isRolling], [[four], true, false]);
    assert.deepEqual([saved.dice, saved.history], [[four], [[four]]]);
  });

  it('ignores another throw and any change of dice while they roll', () => {
    game.throwDice();
    game.throwDice();
    game.addDie('d8');
    game.removeDie('d6');
    assert.equal(view.isRolling, true);
    assert.equal(names().filter((name) => name === 'throwDice').length, 1);
    assert.deepEqual(view.dice, [five]);
  });

  it('adds and removes dice, clearing the last result', async () => {
    await throwAndLand([four]);
    game.addDie('d8');
    assert.deepEqual([view.dice.map(({ kind }) => kind), view.hasResult], [['d6', 'd8'], false]);
    game.removeDie('d6');
    game.removeDie('d8');
    assert.deepEqual(view.dice.map(({ kind }) => kind), ['d8']);
  });

  it('never goes over the maximum', () => {
    for (let index = 0; index < 20; index += 1) game.addDie('d6');
    assert.equal(view.dice.length, 10);
  });

  it('celebrates only the dice that are alike', async () => {
    await throwAndLand([four, { kind: 'd8', value: 4 }, four]);
    assert.deepEqual(calls.find(([name]) => name === 'highlight'), ['highlight', [0, 2]]);
    assert.ok(names().includes('cheer') && names().includes('playDouble'));
  });

  it('does not celebrate the same number on different dice', async () => {
    await throwAndLand([four, { kind: 'd8', value: 4 }]);
    assert.ok(!names().includes('cheer') && !names().includes('playDouble'));
  });

  it('throws again at once after a double, ending the celebration', async () => {
    await throwAndLand([four, four]);
    calls.length = 0;
    game.throwDice();
    assert.deepEqual(names(), ['stopCheer', 'throwDice']);
  });

  it('remembers the mute button', () => {
    game.toggleMute();
    assert.deepEqual([calls.at(-1), view.isMuted, saved.isMuted], [['setMuted', true], true, true]);
  });

  it('clears the history', async () => {
    await throwAndLand([four]);
    game.clearHistory();
    assert.deepEqual([view.history, saved.history], [[], []]);
  });
});
