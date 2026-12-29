import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { createAnimator } from '../../www/games/dice/src/animator.js';

describe('animator', () => {
  let pending, renderCount, animator;
  const runFrame = (time) => { const callback = pending.shift(); callback?.(time); };

  beforeEach(() => {
    pending = [];
    renderCount = 0;
    animator = createAnimator({ render: () => { renderCount += 1; }, requestFrame: (callback) => pending.push(callback) });
  });

  it('draws once when asked, however many times', () => {
    animator.requestRender();
    animator.requestRender();
    runFrame(0);
    assert.deepEqual([renderCount, pending.length], [1, 0]);
  });

  it('draws only while something moves', () => {
    let framesLeft = 3;
    animator.animate(() => { framesLeft -= 1; return framesLeft > 0; });
    for (let time = 0; pending.length; time += 16) runFrame(time);
    assert.deepEqual([framesLeft, renderCount], [0, 3]);
  });

  it('gives the seconds since the last frame, without jumping after a pause', () => {
    const elapsed = [];
    animator.animate((seconds) => elapsed.push(seconds) < 3);
    runFrame(1000);
    runFrame(1020);
    runFrame(9000);
    assert.equal(elapsed[1], 0.02);
    assert.ok(elapsed[2] < 0.1);
  });
});
