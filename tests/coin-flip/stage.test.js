import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeEach, describe, it } from 'node:test';
import { JSDOM } from 'jsdom';
import { createStage } from '../../www/games/coin-flip/src/stage.js';

const html = readFileSync(new URL('../../www/games/coin-flip/index.html', import.meta.url), 'utf8');

describe('coin stage', () => {
  let container, stage, animations, isStill;
  // Where each coin rests: 24 degrees towards the player shows heads, half a turn more shows tails.
  const shownSides = () => [...container.querySelectorAll('[data-coin]')].map(({ style }) => ({ 'rotateX(24deg)': 'heads', 'rotateX(204deg)': 'tails' })[style.transform]);
  const coinTurns = () => animations.filter(({ element }) => element.hasAttribute('data-coin'));

  beforeEach(() => {
    const { window } = new JSDOM(html);
    animations = [];
    isStill = false;
    window.Element.prototype.animate = function animate(keyframes, options) { animations.push({ element: this, keyframes, options }); };
    container = window.document.querySelector('[data-stage]');
    stage = createStage(container, { isStill: () => isStill });
  });

  it('shows as many coins as asked, on the side asked', () => {
    stage.showCoins(['heads']);
    assert.deepEqual(shownSides(), ['heads']);
    stage.showCoins(['heads', 'tails', 'heads']);
    assert.deepEqual(shownSides(), ['heads', 'tails', 'heads']);
    stage.showCoins(['tails', 'heads']);
    assert.deepEqual(shownSides(), ['tails', 'heads']);
  });

  it('turns each coin five times, from the side it shows to its own result', (context) => {
    context.mock.timers.enable({ apis: ['setTimeout'] });
    stage.showCoins(['heads', 'tails']);
    stage.flipCoins(['tails', 'heads']);
    const turns = coinTurns().map(({ keyframes }) => [keyframes[0].transform, keyframes.at(-1).transform]);
    assert.deepEqual(turns, [
      ['rotateZ(0deg) rotateX(24deg)', 'rotateZ(0deg) rotateX(2004deg)'],
      ['rotateZ(0deg) rotateX(204deg)', 'rotateZ(0deg) rotateX(1824deg)'],
    ]);
    assert.deepEqual(shownSides(), ['tails', 'heads']);
  });

  it('lands the coins one just after the other', (context) => {
    context.mock.timers.enable({ apis: ['setTimeout'] });
    stage.showCoins(['heads', 'heads', 'heads']);
    stage.flipCoins(['heads', 'heads', 'heads']);
    const [first, second, third] = coinTurns().map(({ options }) => options.delay);
    assert.ok(first === 0 && second > first && third > second);
  });

  it('is over once the last coin has landed', async (context) => {
    context.mock.timers.enable({ apis: ['setTimeout'] });
    let isOver = false;
    stage.showCoins(['heads', 'heads', 'heads']);
    stage.flipCoins(['heads', 'heads', 'heads']).then(() => { isOver = true; });
    context.mock.timers.tick(1900);
    await new Promise(setImmediate);
    assert.equal(isOver, false);
    context.mock.timers.tick(200);
    await new Promise(setImmediate);
    assert.equal(isOver, true);
  });

  it('only shows the result, and soon, when the player prefers less motion', async (context) => {
    context.mock.timers.enable({ apis: ['setTimeout'] });
    isStill = true;
    stage.showCoins(['heads']);
    const landing = stage.flipCoins(['tails']);
    context.mock.timers.tick(200);
    await landing;
    assert.equal(animations.length, 0);
    assert.deepEqual(shownSides(), ['tails']);
  });
});
