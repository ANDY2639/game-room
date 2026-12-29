import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { HISTORY_LIMIT, recordThrow } from '../../www/games/dice/src/history.js';
import { createStorage } from '../../www/games/dice/src/storage.js';

function createFakeStorage(entries = {}) {
  const items = new Map(Object.entries(entries));
  return { getItem: (key) => items.get(key) ?? null, setItem: (key, value) => items.set(key, value), items };
}

const throwOf = (value) => [{ kind: 'd6', value }];

describe('history', () => {
  it('puts the latest throw first', () => {
    assert.deepEqual(recordThrow(recordThrow([], throwOf(1)), throwOf(2)), [throwOf(2), throwOf(1)]);
  });

  it('forgets the oldest throws', () => {
    const history = Array.from({ length: HISTORY_LIMIT + 5 }).reduce((current, _, index) => recordThrow(current, throwOf((index % 6) + 1)), []);
    assert.equal(history.length, HISTORY_LIMIT);
  });
});

describe('storage', () => {
  it('opens the first visit with exactly one D6, sound on and no history', () => {
    const saved = createStorage(createFakeStorage()).load();
    assert.deepEqual(saved.dice.map(({ kind }) => kind), ['d6']);
    assert.deepEqual([saved.isMuted, saved.history], [false, []]);
  });

  it('remembers the dice, the mute and the history', () => {
    const storage = createStorage(createFakeStorage());
    const state = { dice: [{ kind: 'd6', value: 2 }, { kind: 'd20', value: 17 }], isMuted: true, history: [throwOf(3)] };
    storage.save(state);
    assert.deepEqual(storage.load(), state);
  });

  it('names its keys after the game', () => {
    const local = createFakeStorage();
    createStorage(local).save({ dice: throwOf(1), isMuted: false, history: [] });
    assert.deepEqual([...local.items.keys()].sort(), ['dice-history', 'dice-settings']);
  });

  const firstVisit = createStorage(createFakeStorage()).load();
  const damaged = {
    'broken text': '{"dice":[',
    'nothing useful': 'null',
    'another shape': '{"dice":"d6","isMuted":"yes"}',
    'no dice': '{"dice":[]}',
    'unknown kinds and values': '{"dice":[{"kind":"d7","value":1},{"kind":"d6","value":9},null]}',
  };
  for (const [name, text] of Object.entries(damaged)) {
    it(`starts again when the saved settings hold ${name}`, () => {
      assert.deepEqual(createStorage(createFakeStorage({ 'dice-settings': text, 'dice-history': text })).load(), firstVisit);
    });
  }

  it('keeps the good throws of a damaged history', () => {
    const history = JSON.stringify([throwOf(3), throwOf(8), [], 4, throwOf(1)]);
    assert.deepEqual(createStorage(createFakeStorage({ 'dice-history': history })).load().history, [throwOf(3), throwOf(1)]);
  });

  it('never brings back more dice than fit', () => {
    const dice = JSON.stringify({ dice: Array.from({ length: 500 }, () => ({ kind: 'd6', value: 1 })) });
    assert.ok(createStorage(createFakeStorage({ 'dice-settings': dice })).load().dice.length <= 10);
  });

  it('plays on when the browser keeps nothing', () => {
    const blocked = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('full'); } };
    const storage = createStorage(blocked);
    assert.deepEqual(storage.load(), firstVisit);
    assert.doesNotThrow(() => storage.save(firstVisit));
  });
});
