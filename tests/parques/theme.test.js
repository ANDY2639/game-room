import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { followTheme } from '../../www/games/parques/src/theme.js';
import { openPage } from './page.js';

describe('look of the screen', () => {
  let look, applyTheme, root, device;
  const isLight = () => root.classList.contains('parques-light');

  beforeEach(() => {
    const { window } = openPage();
    root = window.document.documentElement;
    device = Object.assign(new window.EventTarget(), { matches: true });
    window.matchMedia = () => device;
    applyTheme = followTheme(window, { readLook: () => look });
  });

  it('is the chosen one, whatever the device has', () => {
    look = 'light';
    applyTheme();
    assert.ok(isLight());
    look = 'dark';
    device.matches = false;
    applyTheme();
    assert.ok(!isLight());
  });

  it('is the one of the device in automatic, also when it changes', () => {
    look = 'system';
    applyTheme();
    assert.ok(!isLight());
    device.matches = false;
    device.dispatchEvent(new root.ownerDocument.defaultView.Event('change'));
    assert.ok(isLight());
  });
});
