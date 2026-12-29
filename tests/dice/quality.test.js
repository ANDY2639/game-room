import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createQuality } from '../../www/games/dice/src/quality.js';

const feed = (quality, seconds) => { for (let frame = 0; frame < 60; frame += 1) quality.measure(seconds); };

describe('picture quality', () => {
  it('never draws more than the screen shows, nor too many pixels', () => {
    assert.equal(createQuality(1).pixelRatio, 1);
    assert.equal(createQuality(3).pixelRatio, 1.5);
  });

  it('stays when frames are quick', () => {
    const quality = createQuality(1.33);
    feed(quality, 1 / 60);
    assert.deepEqual([quality.lower(), quality.pixelRatio], [false, 1.33]);
  });

  it('goes down step by step while frames are slow, to a limit', () => {
    const quality = createQuality(1.33);
    const ratios = [];
    for (let round = 0; round < 4; round += 1) {
      feed(quality, 1 / 20);
      quality.lower();
      ratios.push(quality.pixelRatio);
    }
    assert.deepEqual(ratios, [1, 0.75, 0.75, 0.75]);
  });
});
