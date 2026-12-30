import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createStorage } from '../../www/games/turns/src/storage.js';

function createFakeStorage(entries = {}) {
  const items = new Map(Object.entries(entries));
  return { getItem: (key) => items.get(key) ?? null, setItem: (key, value) => items.set(key, value), items };
}

describe('turns storage', () => {
  it('opens the first visit with the sound on', () => {
    assert.deepEqual(createStorage(createFakeStorage()).load(), { isMuted: false });
  });

  it('remembers the mute, under a key of its own', () => {
    const local = createFakeStorage();
    createStorage(local).save({ isMuted: true });
    assert.deepEqual(createStorage(local).load(), { isMuted: true });
    assert.deepEqual([...local.items.keys()], ['turns-settings']);
  });

  it('starts with the sound on when it finds something else', () => {
    assert.deepEqual(createStorage(createFakeStorage({ 'turns-settings': '{"isMuted":"yes"}' })).load(), { isMuted: false });
  });
});
