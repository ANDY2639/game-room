import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import { createPace } from '../../www/games/parques/src/pace.js';

const settle = () => new Promise(setImmediate);

describe('parques pace', () => {
  let pace, finished;
  const note = (name) => () => finished.push(name);
  const pass = async (time) => { mock.timers.tick(time); await settle(); };

  beforeEach(() => {
    mock.timers.enable({ apis: ['setTimeout'] });
    pace = createPace();
    finished = [];
  });
  afterEach(() => mock.timers.reset());

  it('waits as long as it is asked to', async () => {
    pace.wait(100).then(note('wait'));
    await pass(99);
    assert.deepEqual(finished, []);
    await pass(1);
    assert.deepEqual(finished, ['wait']);
  });

  it('cuts short only the waits that can be skipped', async () => {
    pace.wait(100).then(note('wait'));
    pace.waitOrSkip(100).then(note('sign'));
    pace.skip();
    await settle();
    assert.deepEqual(finished, ['sign']);
    await pass(100);
    assert.deepEqual(finished, ['sign', 'wait']);
  });

  it('never goes on after stopping, not even when asked to wait again', async () => {
    pace.wait(100).then(note('wait'));
    pace.waitOrSkip(100).then(note('sign'));
    pace.stop();
    pace.skip();
    pace.wait(10).then(note('late'));
    await pass(1000);
    assert.deepEqual(finished, []);
  });
});
