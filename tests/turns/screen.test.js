import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeEach, describe, it } from 'node:test';
import { JSDOM } from 'jsdom';
import { createScreen } from '../../www/games/turns/src/screen.js';

const html = readFileSync(new URL('../../www/games/turns/index.html', import.meta.url), 'utf8');
const waiting = { phase: 'waiting', mode: 'first', fingers: [], count: 3, litId: null, order: [], isMuted: false };

describe('turns screen', () => {
  let document, screen, calls;
  const byText = (text) => [...document.querySelectorAll('button')].find((button) => button.textContent.trim() === text);
  const byLabel = (label) => document.querySelector(`[aria-label="${label}"]`);
  const update = (changes) => screen.update({ ...waiting, ...changes });

  beforeEach(() => {
    ({ document } = new JSDOM(html).window);
    calls = [];
    screen = createScreen(document, {
      onChooseMode: (mode) => calls.push(['mode', mode]),
      onMute: () => calls.push(['mute']),
      onStartOver: () => calls.push(['startOver']),
    });
    update({});
  });

  it('offers the two modes and marks the chosen one', () => {
    const pressed = () => ['¿Quién empieza?', 'Orden de turnos'].map((text) => byText(text).getAttribute('aria-pressed'));
    assert.deepEqual(pressed(), ['true', 'false']);
    byText('Orden de turnos').click();
    byText('¿Quién empieza?').click();
    assert.deepEqual(calls, [['mode', 'order'], ['mode', 'first']]);
    update({ mode: 'order' });
    assert.deepEqual(pressed(), ['false', 'true']);
  });

  it('says what is going on', () => {
    const status = () => document.querySelector('[aria-live=polite]').textContent;
    assert.equal(status(), 'De 2 a 10 personas');
    update({ phase: 'chosen' });
    assert.equal(status(), '¡Ya hay quien empiece!');
  });

  it('names the mute button for what it will do', () => {
    byLabel('Silenciar').click();
    assert.deepEqual(calls, [['mute']]);
    update({ isMuted: true });
    assert.ok(byLabel('Activar el sonido'));
  });

  // Browsers only turn the first finger on the screen into a click.
  it('answers to a tap while other fingers rest on the pad, and only once to a normal one', () => {
    const { Event } = document.defaultView;
    const tap = (button, isPrimary) => {
      button.dispatchEvent(Object.assign(new Event('pointerup', { bubbles: true }), { isPrimary }));
      if (isPrimary) button.click();
    };
    update({ phase: 'chosen' });
    tap(byText('Otra vez'), false);
    tap(byText('Orden de turnos'), false);
    tap(byLabel('Silenciar'), false);
    assert.deepEqual(calls, [['startOver'], ['mode', 'order'], ['mute']]);
    tap(byLabel('Silenciar'), true);
    assert.equal(calls.length, 4);
  });

  it('offers to start over only with a result', () => {
    const offered = () => [...document.querySelectorAll('button')].filter((button) => button.textContent.trim() === 'Otra vez' && !button.closest('[hidden]'));
    for (const phase of ['waiting', 'counting', 'choosing']) {
      update({ phase });
      assert.equal(offered().length, 0, phase);
    }
    for (const phase of ['chosen', 'ordered']) {
      update({ phase });
      assert.equal(offered().length, 1, phase);
      offered()[0].click();
    }
    assert.deepEqual(calls, [['startOver'], ['startOver']]);
  });
});
