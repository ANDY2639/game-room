import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { createSettings, createMatchSettings } from '../../www/games/parques/src/settings.js';
import { createStorage } from '../../www/games/parques/src/storage.js';
import { startRoll } from '../../www/games/parques/src/turn.js';
import { play, readProgress, setUp } from './table.js';

describe('storage', () => {
  let kept, storage;

  beforeEach(() => {
    kept = {};
    const localStorage = { getItem: (key) => kept[key] ?? null, setItem: (key, value) => { kept[key] = value; } };
    storage = createStorage({ localStorage });
  });

  it('starts with soplo and every buff and debuff on, four pawns and two players', () => {
    const { playerCount, pawnCount, hasSoplo, hasEffects, disabledEffects, hasSound, hasVibration, look, seats } = storage.loadSettings();
    assert.deepEqual([playerCount, pawnCount, hasSoplo, hasEffects, disabledEffects, hasSound, hasVibration, look, seats.length], [2, 4, true, true, [], true, true, 'system', 6]);
    assert.equal(storage.loadMatch(), null);
  });

  it('turns the settings into the players of a match, naming the ones without a name', () => {
    const settings = { ...createSettings(), playerCount: 3, pawnCount: 2 };
    settings.seats[0] = { name: '  Ana ', isMachine: false };
    settings.seats[1] = { name: '', isMachine: true };
    assert.deepEqual(createMatchSettings(settings), {
      players: [
        { color: 'red', name: 'Ana', isMachine: false },
        { color: 'yellow', name: 'Jugador 2', isMachine: true },
        { color: 'blue', name: 'Jugador 3', isMachine: false },
      ],
      pawnCount: 2, hasSoplo: true, hasEffects: true, disabledEffects: [],
    });
  });

  it('restores a match in the middle of a roll, and the settings, under its own keys', () => {
    const { match } = startRoll(setUp([[3, 20], [40, 41]]), [6, 3]);
    const settings = { ...createSettings(), hasSoplo: false };
    storage.saveMatch(match);
    storage.saveSettings(settings);
    assert.deepEqual(Object.keys(kept), ['parques-match', 'parques-settings']);
    assert.deepEqual(storage.loadMatch(), match);
    assert.deepEqual(storage.loadSettings(), settings);
    storage.saveMatch(null);
    assert.equal(storage.loadMatch(), null);
  });

  it('restores a match saved before there were more helps and traps, and it can be played', () => {
    const createPawn = (progress) => ({ progress, hasShield: false });
    const old = {
      players: [['red', [3, 20]], ['yellow', [40, 41]]].map(([color, progress]) => ({ color, name: color, isMachine: false, isAsleep: false, pawns: progress.map(createPawn) })),
      pawnCount: 2, soplo: false, hasEffects: true, disabledEffects: [], effects: { 10: { type: 'mine', distance: 3 } }, turn: 0, jailTries: 0, roll: null, winner: null,
    };
    storage.saveMatch(old);
    assert.equal(storage.loadMatch().hasSoplo, true);
    const { match } = play(storage.loadMatch(), [6, 1], [0, 7]);
    assert.deepEqual([readProgress(match, 0), match.turn], [[7, 20], 1]);
  });

  it('starts with the usual choice for what was saved under another name, and keeps the rest', () => {
    storage.saveSettings({ soplo: false, sound: false, vibration: false, hasEffects: false, playerCount: 3 });
    assert.deepEqual(storage.loadSettings(), { ...createSettings(), hasEffects: false, playerCount: 3 });
  });

  it('starts from scratch with something it cannot read, or with no storage at all', () => {
    kept = { 'parques-match': '{', 'parques-settings': '[' };
    assert.equal(storage.loadMatch(), null);
    assert.equal(storage.loadSettings().playerCount, 2);
    const blocked = createStorage({ get localStorage() { throw new Error('blocked'); } });
    blocked.saveMatch(null);
    assert.equal(blocked.loadMatch(), null);
  });
});
