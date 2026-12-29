import assert from 'node:assert/strict';
import { describe, it, mock } from 'node:test';
import { JSDOM } from 'jsdom';
import { createCelebration } from '../../www/games/dice/src/celebration.js';

describe('celebration of a double', () => {
  it('shows on the tray, ends by itself and can be cut short', () => {
    mock.timers.enable({ apis: ['setTimeout'] });
    const { document } = new JSDOM('<div id="tray"><div data-confetti></div></div>').window;
    const tray = document.querySelector('#tray');
    const celebration = createCelebration(tray, { random: () => 0.5 });
    const isOn = () => 'cheering' in tray.dataset;

    celebration.start();
    assert.ok(isOn() && tray.querySelector('[data-confetti]').childElementCount > 0);
    mock.timers.tick(5000);
    assert.ok(!isOn());

    celebration.start();
    celebration.stop();
    assert.ok(!isOn());
    mock.timers.reset();
  });
});
