import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { resolveTheme } from '../../www/games/snakes-and-ladders/src/theme.js';

describe('theme', () => {
  it('obeys light and dark over the system', () => {
    assert.equal(resolveTheme('light', { systemDark: true }), 'light');
    assert.equal(resolveTheme('dark', { systemDark: false }), 'dark');
  });

  it('follows the device when set to system', () => {
    assert.equal(resolveTheme('system', { systemDark: true }), 'dark');
    assert.equal(resolveTheme('system', { systemDark: false }), 'light');
  });

  it('puts the page that shows the game before the device when set to system', () => {
    assert.equal(resolveTheme('system', { hostTheme: 'dark', systemDark: false }), 'dark');
    assert.equal(resolveTheme('system', { hostTheme: 'light', systemDark: true }), 'light');
  });
});
