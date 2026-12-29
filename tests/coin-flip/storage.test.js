import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createStorage } from '../../www/games/coin-flip/src/storage.js';

function createFakeStorage(entries = {}) {
  const items = new Map(Object.entries(entries));
  return { getItem: (key) => items.get(key) ?? null, setItem: (key, value) => items.set(key, value), items };
}

const firstVisit = { coinCount: 1, isMuted: false, totals: { heads: 0, tails: 0 }, latest: [] };
const played = { coinCount: 3, isMuted: true, totals: { heads: 12, tails: 9 }, latest: [['heads', 'tails', 'heads'], ['tails']] };

describe('coin storage', () => {
  it('opens the first visit with one coin, sound on and nothing counted', () => {
    assert.deepEqual(createStorage(createFakeStorage()).load(), firstVisit);
  });

  it('remembers the number of coins, the mute, the counts and the latest throws', () => {
    const local = createFakeStorage();
    createStorage(local).save(played);
    assert.deepEqual(createStorage(local).load(), played);
  });

  it('names its keys after the game', () => {
    const local = createFakeStorage();
    createStorage(local).save(played);
    assert.deepEqual([...local.items.keys()].sort(), ['coin-flip-settings', 'coin-flip-throws']);
  });

  const damaged = {
    'broken text': '{"coinCount":',
    'nothing useful': 'null',
    'another shape': '{"coinCount":"3","isMuted":"yes","totals":[1,2],"latest":"heads"}',
    'impossible numbers': '{"coinCount":7,"totals":{"heads":-1,"tails":2.5},"latest":[["edge"],[],["heads","heads","heads","heads"]]}',
  };
  for (const [name, text] of Object.entries(damaged)) {
    it(`starts again when it finds ${name}`, () => {
      assert.deepEqual(createStorage(createFakeStorage({ 'coin-flip-settings': text, 'coin-flip-throws': text })).load(), firstVisit);
    });
  }

  it('plays on when the browser keeps nothing', () => {
    const storage = createStorage({ getItem() { throw new Error('blocked'); }, setItem() { throw new Error('full'); } });
    assert.deepEqual(storage.load(), firstVisit);
    assert.doesNotThrow(() => storage.save(played));
    assert.deepEqual(createStorage(null).load(), firstVisit);
  });
});
