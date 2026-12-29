import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { createStorage } from '../../www/games/snakes-and-ladders/src/storage.js';

describe('storage', () => {
  let kept, storage;

  beforeEach(() => {
    kept = {};
    const localStorage = { getItem: (key) => kept[key] ?? null, setItem: (key, value) => { kept[key] = value; } };
    storage = createStorage({ localStorage });
  });

  // This format is on the family's tablet: a change here loses their matches.
  it('keeps the keys and the format players already have saved', () => {
    const seats = [{ name: 'Ana', cpu: false, color: 3 }];
    const settings = { sound: true, vibration: false, effects: true, look: 'dark', level: 'hard', reshuffle: 2, disabled: ['sleep'] };
    storage.saveTable({ seats, count: 2, game: null, settings: { ...settings, sixAgain: false } });
    storage.saveWins([{ winner: 'Ana', players: ['Ana', 'Luis'], date: 5 }]);
    assert.deepEqual(JSON.parse(kept['escaleras-serpientes']), { seats, count: 2, game: null, settings, sixAgain: false });
    assert.deepEqual(JSON.parse(kept['escaleras-serpientes-historico']), [{ winner: 'Ana', players: ['Ana', 'Luis'], date: 5 }]);
  });

  it('loads what it saved', () => {
    const { settings, ...table } = { ...storage.loadTable(), count: 4 };
    const changed = { ...table, settings: { ...settings, sixAgain: false, look: 'light' } };
    storage.saveTable(changed);
    assert.deepEqual(storage.loadTable(), changed);
  });

  it('starts from scratch with nothing saved, or with something it cannot read', () => {
    const { seats, count, game, settings } = storage.loadTable();
    assert.deepEqual([seats.length, count, game, settings.reshuffle, settings.sixAgain], [6, 2, null, 3, true]);
    assert.deepEqual(storage.loadWins(), []);
    kept = { 'escaleras-serpientes': '{', 'escaleras-serpientes-historico': '[' };
    assert.equal(storage.loadTable().count, 2);
    assert.deepEqual(storage.loadWins(), []);
  });

  it('completes the seats and matches of older versions', () => {
    kept['escaleras-serpientes'] = JSON.stringify({ seats: [{ name: 'Ana' }], count: 2, sixAgain: true, game: { players: [{ name: 'Ana', pos: 4 }, { name: 'Luis', pos: 0, seat: 3 }], turn: 0, winner: null, sixAgain: true } });
    const { seats, game } = storage.loadTable();
    assert.deepEqual(seats[0], { name: 'Ana', cpu: false, color: 0 });
    assert.equal(seats.length, 6);
    assert.equal(game.jumps[4], 25);
    assert.deepEqual(game.players.map(({ seat, color }) => [seat, color]), [[0, 0], [3, 3]]);
  });
});
