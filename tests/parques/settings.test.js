import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { adoptColors, createSettings, createMatchSettings, removeSeats } from '../../www/games/parques/src/settings.js';

describe('seats of the table', () => {
  it('move up when someone leaves, and stay six', () => {
    const settings = { ...createSettings(), playerCount: 4 };
    settings.seats = ['Ana', 'Luis', 'Sol', 'Leo', '', ''].map((name) => ({ name, isMachine: name === 'Leo' }));
    const { seats, playerCount } = removeSeats(settings, ['red', 'yellow']);
    assert.equal(playerCount, 2);
    assert.deepEqual(seats.map(({ name }) => name), ['Luis', 'Leo', '', '', '', '']);
    assert.deepEqual(seats.slice(0, 2).map(({ color }) => color), ['green', 'blue']);
    assert.deepEqual(seats.map(({ isMachine }) => isMachine), [false, true, false, false, false, false]);
  });

  it('leave the first turn to whoever came after the player that left', () => {
    const settings = { ...createSettings(), playerCount: 3 };
    settings.seats = [['Ana', 'yellow'], ['Luis', 'green'], ['Sol', 'red'], ['', undefined], ['', undefined], ['', undefined]].map(([name, color]) => ({ name, isMachine: false, color }));
    const { seats } = removeSeats(settings, ['yellow']);
    assert.deepEqual(seats.slice(0, 2).map(({ name, color }) => [name, color]), [['Sol', 'red'], ['Luis', 'green']]);
  });

  it('play in the order of the board, each one with its name', () => {
    const settings = { ...createSettings(), playerCount: 3 };
    settings.seats = [['Ana', 'yellow'], ['Luis', 'green'], ['', 'red'], ['', 'red'], ['', 'red'], ['', 'red']].map(([name, color]) => ({ name, isMachine: false, color }));
    assert.deepEqual(createMatchSettings(settings).players.map(({ name, color }) => [name, color]), [['Ana', 'yellow'], ['Jugador 2', 'red'], ['Luis', 'green']]);
  });

  it('take the colours of a match saved before they could be chosen', () => {
    const settings = createSettings();
    const players = [{ color: 'red' }, { color: 'blue' }, { color: 'yellow' }];
    const adopted = adoptColors({ ...settings, playerCount: 3 }, players);
    assert.deepEqual(adopted.seats.slice(0, 3).map(({ color }) => color), ['red', 'blue', 'yellow']);
    assert.equal(adoptColors(adopted, players.toReversed()), adopted);
  });

  it('stay the same when nobody leaves', () => {
    const settings = createSettings();
    assert.deepEqual(removeSeats(settings, []), { seats: settings.seats, playerCount: settings.playerCount });
  });
});
