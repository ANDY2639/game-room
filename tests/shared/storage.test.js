import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createSafeStorage, findLocalStorage } from '../../www/shared/storage.js';

function createFakeStorage(entries = {}) {
  const items = new Map(Object.entries(entries));
  return { getItem: (key) => items.get(key) ?? null, setItem: (key, value) => items.set(key, value) };
}

describe('safe storage', () => {
  it('gives back what was written', () => {
    const storage = createSafeStorage(createFakeStorage());
    storage.write('game-settings', { isMuted: true });
    assert.deepEqual(storage.read('game-settings'), { isMuted: true });
  });

  it('finds nothing where there is nothing, or broken text', () => {
    const storage = createSafeStorage(createFakeStorage({ broken: '{"isMuted":' }));
    assert.deepEqual([storage.read('missing'), storage.read('broken')], [null, null]);
  });

  it('goes on when the browser keeps nothing', () => {
    const refusing = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('full'); } };
    for (const storage of [createSafeStorage(refusing), createSafeStorage(null)]) {
      assert.doesNotThrow(() => storage.write('game-settings', {}));
      assert.equal(storage.read('game-settings'), null);
    }
  });

  it('is looked for without failing where even asking is forbidden', () => {
    const localStorage = createFakeStorage();
    assert.equal(findLocalStorage({ localStorage }), localStorage);
    assert.equal(findLocalStorage({ get localStorage() { throw new Error('denied'); } }), null);
  });
});
