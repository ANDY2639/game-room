import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeEach, describe, it } from 'node:test';
import { JSDOM } from 'jsdom';
import { createStage } from '../../www/games/turns/src/stage.js';

const html = readFileSync(new URL('../../www/games/turns/index.html', import.meta.url), 'utf8');
const waiting = { phase: 'waiting', mode: 'first', fingers: [], count: 3, litId: null, order: [], isMuted: false };
const fingers = [
  { id: 1, color: 'mango', spot: { x: 0.5, y: 0.9 } },
  { id: 2, color: 'red', spot: { x: 0.5, y: 0.1 } },
  { id: 3, color: 'blue', spot: { x: 0.05, y: 0.5 } },
];

describe('turns stage', () => {
  let document, area, stage;
  const resize = (width, height) => {
    const pad = area.querySelector('[data-pad]');
    Object.defineProperties(pad, { clientWidth: { value: width, configurable: true }, clientHeight: { value: height, configurable: true } });
  };
  const isShown = (name) => area.querySelector(`[data-${name}]`).closest('[hidden]') === null;
  const drawn = () => [...area.querySelectorAll('[data-finger]')];
  const looks = () => drawn().map((finger) => finger.dataset.look);
  const update = (changes) => stage.update({ ...waiting, ...changes });

  beforeEach(() => {
    ({ document } = new JSDOM(html).window);
    area = document.querySelector('[data-area]');
    area.style.setProperty('--marker', '100px');
    area.style.setProperty('--label-width', '400px');
    resize(1000, 600);
    stage = createStage(area);
    update({});
  });

  it('invites from both sides of the table until there are two fingers', () => {
    const prompts = () => [...area.querySelectorAll('[data-prompt-text]')].map(({ textContent }) => textContent);
    assert.ok(isShown('prompt') && isShown('hints') && !isShown('countdown') && !isShown('result'));
    assert.deepEqual(prompts(), ['Pongan un dedo cada uno', 'Pongan un dedo cada uno']);
    update({ fingers: fingers.slice(0, 1) });
    assert.ok(isShown('prompt') && !isShown('hints'));
    assert.deepEqual(prompts(), ['Falta alguien más', 'Falta alguien más']);
    update({ fingers, phase: 'counting' });
    assert.ok(!isShown('prompt') && isShown('countdown'));
  });

  it('counts down in the middle', () => {
    update({ fingers, phase: 'counting', count: 2 });
    assert.equal(area.querySelector('[data-countdown]').textContent, '2');
  });

  it('draws a marker under each finger, inside the pad, and follows it', () => {
    update({ fingers });
    assert.deepEqual(drawn().map(({ style }) => style.transform), ['translate(450px, 490px)', 'translate(450px, 10px)', 'translate(0px, 250px)']);
    const [first] = drawn();
    update({ fingers: [{ ...fingers[0], spot: { x: 0.2, y: 0.5 } }] });
    assert.deepEqual(drawn(), [first]);
    assert.equal(first.style.transform, 'translate(150px, 250px)');
    update({});
    assert.equal(drawn().length, 0);
  });

  it('gives each finger its colour', () => {
    update({ fingers });
    assert.equal(new Set(drawn().map(({ className }) => className)).size, 3);
  });

  it('lights one finger and dims those still waiting', () => {
    update({ fingers });
    assert.deepEqual(looks(), ['idle', 'idle', 'idle']);
    update({ fingers, phase: 'choosing', mode: 'order', litId: 2, order: [3] });
    assert.deepEqual(looks(), ['dimmed', 'lit', 'placed']);
  });

  it('turns each number towards its player', () => {
    update({ fingers, phase: 'ordered', mode: 'order', order: [3, 1, 2] });
    const numbers = drawn().map((finger) => finger.querySelector('[data-number]'));
    assert.deepEqual(numbers.map(({ textContent }) => textContent), ['2', '3', '1']);
    assert.deepEqual(numbers.map(({ style }) => style.transform), ['rotate(0deg)', 'rotate(180deg)', 'rotate(90deg)']);
  });

  it('fills the pad with the winner and turns the words towards them', () => {
    update({ fingers, phase: 'chosen', litId: 2 });
    assert.ok(isShown('result'));
    assert.equal(drawn().length, 0);
    const label = area.querySelector('[data-label]');
    assert.equal(label.textContent.trim(), '¡Tú empiezas!');
    assert.equal(label.style.transform, 'translate(500px, 190px) rotate(180deg)');
    update({});
    assert.ok(!isShown('result'));
  });

  it('keeps "Otra vez" away from a winner on the right', () => {
    const side = () => area.querySelector('[data-again-corner]').dataset.againCorner;
    update({ fingers, phase: 'chosen', litId: 3 });
    assert.equal(side(), 'right');
    update({ fingers: [{ ...fingers[0], spot: { x: 0.9, y: 0.9 } }], phase: 'chosen', litId: 1 });
    assert.equal(side(), 'left');
  });

  it('puts everything back in place when the screen turns', () => {
    update({ fingers });
    resize(300, 700);
    stage.fit();
    assert.equal(drawn()[0].style.transform, 'translate(100px, 580px)');
  });

  it('finds the finger under the mouse', () => {
    update({ fingers });
    assert.equal(stage.findFingerId({ x: 0.52, y: 0.88 }), 1);
    assert.equal(stage.findFingerId({ x: 0.8, y: 0.5 }), undefined);
  });
});
