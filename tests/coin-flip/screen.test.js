import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeEach, describe, it } from 'node:test';
import { JSDOM } from 'jsdom';
import { createScreen } from '../../www/games/coin-flip/src/screen.js';

const html = readFileSync(new URL('../../www/games/coin-flip/index.html', import.meta.url), 'utf8');
const resting = { coinCount: 1, sides: ['heads'], isMuted: false, totals: { heads: 0, tails: 0 }, latest: [], isFlying: false, hasResult: false };

describe('coin screen', () => {
  let document, screen, calls;
  const find = (selector) => document.querySelector(selector);
  const byLabel = (label) => find(`[aria-label="${label}"]`);
  const update = (changes) => screen.update({ ...resting, ...changes });
  const status = () => find('[aria-live=polite]').textContent;
  const latest = () => [...document.querySelectorAll('[data-latest] li')];

  beforeEach(() => {
    ({ document } = new JSDOM(html).window);
    calls = [];
    const note = (name) => () => calls.push([name]);
    screen = createScreen(document, { onFlip: note('flip'), onMute: note('mute'), onStartOver: note('startOver'), onChooseCoinCount: (coinCount) => calls.push(['choose', coinCount]) });
    update({});
  });

  it('flips from the button and from the tray', () => {
    find('[data-flip]').click();
    byLabel('Lanzar la moneda').click();
    assert.deepEqual(calls, [['flip'], ['flip']]);
  });

  it('invites to tap, says when it is in the air and announces the result', () => {
    assert.equal(status(), 'Toca la moneda');
    update({ isFlying: true });
    assert.equal(status(), 'Girando…');
    assert.equal(find('[data-flip]').textContent, 'Girando…');
    assert.equal(find('[data-flip]').getAttribute('aria-disabled'), 'true');
    update({ sides: ['tails'], hasResult: true });
    assert.equal(status(), 'Salió sello');
    assert.equal(find('[data-flip]').textContent, 'Lanzar');
  });

  it('speaks of several coins in plural', () => {
    update({ coinCount: 3, sides: ['heads', 'heads', 'heads'] });
    assert.equal(status(), 'Toca las monedas');
    assert.ok(byLabel('Lanzar las monedas'));
    update({ coinCount: 3, sides: ['heads', 'tails', 'heads'], hasResult: true });
    assert.equal(status(), '2 caras y 1 sello');
  });

  it('shows the burst only with a result', () => {
    const burst = find('[data-burst]');
    assert.equal(burst.hasAttribute('data-shown'), false);
    update({ hasResult: true });
    assert.deepEqual([burst.hasAttribute('data-shown'), burst.textContent.trim()], [true, '¡Cara!']);
    update({ coinCount: 2, sides: ['tails', 'heads'], hasResult: true });
    assert.equal(burst.textContent.trim(), '¡1 cara y 1 sello!');
    update({ isFlying: true });
    assert.equal(burst.hasAttribute('data-shown'), false);
  });

  it('offers one, two or three coins and marks the chosen one', () => {
    const labels = ['1 moneda', '2 monedas', '3 monedas'];
    const pressed = () => labels.map((label) => byLabel(label).getAttribute('aria-pressed'));
    assert.deepEqual(pressed(), ['true', 'false', 'false']);
    byLabel('3 monedas').click();
    assert.deepEqual(calls, [['choose', 3]]);
    update({ coinCount: 3 });
    assert.deepEqual(pressed(), ['false', 'false', 'true']);
  });

  it('cannot change the number of coins while they are in the air', () => {
    update({ isFlying: true });
    byLabel('2 monedas').click();
    assert.deepEqual(calls, []);
  });

  it('counts each side', () => {
    update({ totals: { heads: 12, tails: 7 } });
    assert.deepEqual([find('[data-total=heads]').textContent, find('[data-total=tails]').textContent], ['12', '7']);
  });

  it('lists the latest throws, one group per throw', () => {
    assert.equal(find('[data-no-throws]').hidden, false);
    update({ latest: [['heads', 'tails', 'heads'], ['tails']] });
    assert.equal(find('[data-no-throws]').hidden, true);
    assert.deepEqual(latest().map((item) => item.textContent.trim()), ['2 caras y 1 sello', 'sello']);
    const drawnSides = latest().map((item) => [...item.querySelectorAll('use')].map((use) => use.getAttribute('href')));
    assert.deepEqual(drawnSides, [['#heads', '#tails', '#heads'], ['#tails']]);
    for (const side of ['#heads', '#tails']) assert.ok(find(`symbol${side}`), side);
  });

  it('starts over', () => {
    byLabel('Empezar de cero').click();
    assert.deepEqual(calls, [['startOver']]);
  });

  it('names the mute button for what it will do', () => {
    byLabel('Silenciar').click();
    assert.deepEqual(calls, [['mute']]);
    update({ isMuted: true });
    assert.ok(byLabel('Activar el sonido'));
  });
});
