import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { findSignTime } from '../../www/games/parques/src/match-timing.js';

describe('parques signs in a row', () => {
  it('give time to read the first one, and never become endless', () => {
    const times = [0, 1, 2, 3].map(findSignTime);
    assert.ok(times[0] >= 2500);
    times.slice(1).forEach((time, index) => assert.ok(time < times[index] && time >= 1000));
    assert.ok(times.reduce((sum, time) => sum + time) <= 9000);
    assert.equal(findSignTime(9), times[3]);
  });
});
