import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeEach, describe, it } from 'node:test';
import { JSDOM } from 'jsdom';
import { createScreen } from '../../www/games/dice/src/screen.js';

const html = readFileSync(new URL('../../www/games/dice/index.html', import.meta.url), 'utf8');
const d6 = (value) => ({ kind: 'd6', value });
const resting = { dice: [d6(5)], history: [], isMuted: false, isRolling: false, hasResult: false };

describe('dice screen', () => {
  let document, screen, calls;
  const find = (selector) => document.querySelector(selector);
  const byLabel = (label) => find(`[aria-label="${label}"]`);
  const update = (changes) => screen.update({ ...resting, ...changes });

  beforeEach(() => {
    ({ document } = new JSDOM(html).window);
    calls = [];
    const note = (name) => (value) => calls.push([name, value].filter((part) => part !== undefined));
    screen = createScreen(document, { onThrow: () => calls.push(['throw']), onAdd: note('add'), onRemove: note('remove'), onMute: () => calls.push(['mute']), onClearHistory: () => calls.push(['clear']) });
    update({});
  });

  it('offers to add and remove the seven kinds', () => {
    for (const name of ['D4', 'D6', 'D8', 'D10', 'D12', 'D20', 'D100']) assert.ok(byLabel(`Agregar un ${name}`) && byLabel(`Quitar un ${name}`), name);
    byLabel('Agregar un D20').click();
    update({ dice: [d6(5), d6(1)] });
    byLabel('Quitar un D6').click();
    assert.deepEqual(calls, [['add', 'd20'], ['remove', 'd6']]);
  });

  it('shows how many of each kind there are', () => {
    update({ dice: [d6(5), d6(1), { kind: 'd8', value: 2 }] });
    const count = (kind) => find(`[data-kind=${kind}] [data-count]`).textContent;
    assert.deepEqual([count('d6'), count('d8'), count('d4')], ['2', '1', '0']);
  });

  it('cannot remove the last die, nor add beyond the maximum, nor change them while they roll', () => {
    assert.equal(byLabel('Quitar un D6').disabled, true);
    update({ dice: Array(10).fill(d6(1)) });
    assert.equal(byLabel('Agregar un D4').disabled, true);
    update({ dice: [d6(5), d6(1)], isRolling: true });
    assert.ok(byLabel('Agregar un D4').disabled && byLabel('Quitar un D6').disabled);
  });

  it('throws from the button and from anywhere on the tray', () => {
    find('[data-throw]').click();
    find('[data-tray]').click();
    assert.deepEqual(calls, [['throw'], ['throw']]);
  });

  it('reads "Rodando…" while the dice roll', () => {
    update({ isRolling: true });
    assert.equal(find('[data-throw]').textContent, 'Rodando…');
    assert.equal(find('[data-throw]').getAttribute('aria-disabled'), 'true');
    assert.match(find('[data-result]').textContent, /Rodando…/);
  });

  it('invites to throw, then shows and announces the result', () => {
    assert.match(find('[data-result]').textContent, /Toca Lanzar/);
    update({ dice: [d6(4), d6(4)], hasResult: true });
    assert.equal(find('[data-result]').textContent, '4 + 4 = 8');
    assert.equal(find('[aria-live=polite]').textContent, 'Resultado: 4 + 4 = 8. ¡Doble!');
  });

  it('names the mute button for what it will do', () => {
    byLabel('Silenciar').click();
    assert.deepEqual(calls, [['mute']]);
    update({ isMuted: true });
    assert.ok(byLabel('Activar el sonido'));
  });

  it('opens and closes the history, with the doubles marked', () => {
    const panel = find('[data-history]');
    assert.equal(panel.hidden, true);
    find('[data-open-history]').click();
    assert.equal(panel.hidden, false);
    update({ history: [[d6(4), d6(4)], [d6(5)]] });
    assert.deepEqual([...panel.querySelectorAll('li')].map((item) => item.textContent), ['4 + 4, doble8', '1 D65']);
    assert.ok(panel.querySelector('li [data-double]'));
    byLabel('Cerrar historial').click();
    assert.equal(panel.hidden, true);
  });

  it('closes the history with Escape and gives the focus back', () => {
    find('[data-open-history]').click();
    assert.equal(document.activeElement, byLabel('Cerrar historial'));
    document.activeElement.dispatchEvent(new document.defaultView.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    assert.equal(find('[data-history]').hidden, true);
    assert.equal(document.activeElement, find('[data-open-history]'));
  });

  it('says when there is no history, and can clear it', () => {
    assert.match(find('[data-history]').textContent, /Todavía no hay lanzamientos/);
    update({ history: [[d6(5)]] });
    assert.equal(find('[data-empty-history]').hidden, true);
    find('[data-clear-history]').click();
    assert.deepEqual(calls, [['clear']]);
  });
});
