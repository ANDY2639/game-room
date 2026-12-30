import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createVibrator } from '../../www/games/parques/src/vibration.js';

describe('vibration', () => {
  it('is felt only while it is on', () => {
    const felt = [];
    let isOn = true;
    const { canVibrate, vibrate } = createVibrator({ vibrate: (pattern) => felt.push(pattern) }, { isOn: () => isOn });
    vibrate(60);
    isOn = false;
    vibrate(90);
    assert.deepEqual([canVibrate, felt], [true, [60]]);
  });

  it('is left out where the device has none', () => {
    const { canVibrate, vibrate } = createVibrator({}, { isOn: () => true });
    assert.equal(canVibrate, false);
    assert.doesNotThrow(() => vibrate(60));
  });
});
