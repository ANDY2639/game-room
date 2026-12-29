import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createVibrator, vibrationFor } from '../../www/games/snakes-and-ladders/src/vibration.js';

const total = (pattern) => pattern.reduce((sum, ms) => sum + ms, 0);
const moving = (pattern) => total(pattern.slice(0, -1));

describe('vibration', () => {
  it('taps once per rung and ends with a blow at the top', () => {
    const pattern = vibrationFor('ladder', 1800);
    assert.equal(pattern.length, 6 * 2 + 1);
    assert.equal(moving(pattern), 1800);
    assert.ok(pattern.at(-1) > pattern[0]);
  });

  it('lasts the whole slide down the snake and ends with a blow', () => {
    const pattern = vibrationFor('snake', 1700);
    assert.ok(Math.abs(moving(pattern) - 1700) <= 140);
    assert.ok(pattern.at(-1) > pattern[0]);
  });

  it('feels different going up and down', () => assert.notDeepEqual(vibrationFor('ladder', 1800), vibrationFor('snake', 1800)));

  it('vibrates only when it is on and the device can', () => {
    const patterns = [];
    let isOn = true;
    const vibrator = createVibrator({ vibrate: (pattern) => patterns.push(pattern) }, { isOn: () => isOn });
    vibrator.vibrate(60);
    isOn = false;
    vibrator.vibrate(90);
    assert.deepEqual([vibrator.canVibrate, patterns], [true, [60]]);
    const still = createVibrator({}, { isOn: () => true });
    assert.equal(still.canVibrate, false);
    assert.doesNotThrow(() => still.vibrate(60));
  });
});
