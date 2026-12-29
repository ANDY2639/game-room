import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { createGame } from '../../www/games/coin-flip/src/game.js';

describe('coin game', () => {
  let game, calls, land, saved, view, results;

  const start = (loaded = {}) => {
    calls = [];
    const note = (name) => (...values) => { calls.push([name, ...values]); };
    game = createGame({
      storage: { load: () => ({ coinCount: 1, isMuted: false, totals: { heads: 0, tails: 0 }, latest: [], ...loaded }), save: (state) => { saved = state; } },
      stage: { showCoins: note('showCoins'), flipCoins: (sides) => { calls.push(['flipCoins', sides]); return new Promise((resolve) => { land = resolve; }); } },
      sounds: { setMuted: note('setMuted'), playFlip: note('playFlip') },
      screen: { update: (state) => { view = state; } },
      random: () => (results.shift() === 'heads' ? 0 : 0.9),
    });
  };
  const flipAndLand = async (...sides) => {
    results = [...sides];
    const isOver = game.flipCoins();
    land();
    await isOver;
  };
  const callsTo = (wanted) => calls.filter(([name]) => name === wanted);

  beforeEach(() => {
    results = [];
    start();
  });

  it('opens with the saved number of coins, showing heads and no result', () => {
    start({ coinCount: 2, isMuted: true });
    assert.deepEqual(calls, [['setMuted', true], ['showCoins', ['heads', 'heads']]]);
    assert.deepEqual([view.coinCount, view.hasResult, view.isFlying], [2, false, false]);
  });

  it('shows, counts and remembers what came up', async () => {
    await flipAndLand('tails');
    assert.deepEqual([view.sides, view.hasResult, view.isFlying], [['tails'], true, false]);
    assert.deepEqual([saved.totals, saved.latest], [{ heads: 0, tails: 1 }, [['tails']]]);
  });

  it('flies and sounds with the same result', async () => {
    game.chooseCoinCount(3);
    await flipAndLand('tails', 'heads', 'tails');
    assert.deepEqual([callsTo('flipCoins'), callsTo('playFlip')], [[['flipCoins', ['tails', 'heads', 'tails']]], [['playFlip', ['tails', 'heads', 'tails']]]]);
    assert.deepEqual([view.totals, view.latest], [{ heads: 1, tails: 2 }, [['tails', 'heads', 'tails']]]);
  });

  it('does not give the result away while the coins are in the air', () => {
    game.flipCoins();
    assert.deepEqual([view.isFlying, view.hasResult, view.latest, view.totals], [true, false, [], { heads: 0, tails: 0 }]);
  });

  it('ignores another flip, and any change of coins, until they land', async () => {
    game.flipCoins();
    game.flipCoins();
    game.chooseCoinCount(3);
    assert.equal(callsTo('flipCoins').length, 1);
    assert.equal(view.coinCount, 1);
    land();
    await new Promise(setImmediate);
    game.flipCoins();
    assert.equal(callsTo('flipCoins').length, 2);
  });

  it('changes the number of coins, clearing the result but not the counts', async () => {
    await flipAndLand('tails');
    game.chooseCoinCount(3);
    assert.deepEqual(calls.at(-1), ['showCoins', ['tails', 'heads', 'heads']]);
    assert.deepEqual([view.hasResult, view.coinCount, saved.coinCount, view.totals.tails], [false, 3, 3, 1]);
  });

  it('starts from zero without changing the coins', async () => {
    start({ coinCount: 2, totals: { heads: 4, tails: 4 } });
    await flipAndLand('heads', 'tails');
    game.startOver();
    assert.deepEqual([view.totals, view.latest, view.hasResult, view.coinCount], [{ heads: 0, tails: 0 }, [], false, 2]);
    assert.deepEqual([saved.totals, saved.latest], [{ heads: 0, tails: 0 }, []]);
  });

  it('remembers the mute button', () => {
    game.toggleMute();
    assert.deepEqual([calls.at(-1), view.isMuted, saved.isMuted], [['setMuted', true], true, true]);
  });
});
