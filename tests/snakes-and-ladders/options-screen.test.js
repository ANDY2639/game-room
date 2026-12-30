import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import { openApp } from './open-app.js';

const SWITCHES = ['#soundBox', '#vibrationBox', '#effectsBox', '#six'];
const OPTIONS = [...SWITCHES, '#look', '#reshuffle', '#buffs', '#debuffs', '#wins'];

describe('options screen', () => {
  let app;
  const pressed = (selector) => app.texts(`${selector} [aria-pressed=true]`);
  const visibleScreens = () => ['#home', '#options', '#winsScreen', '#game'].filter((selector) => app.isVisible(selector));

  beforeEach(() => {
    mock.timers.enable({ apis: ['setTimeout', 'Date'] });
    app = openApp();
  });
  afterEach(() => mock.timers.reset());

  it('opens from the start screen, and closes with the arrow or with Listo', () => {
    for (const selector of OPTIONS) assert.ok(!app.isVisible(selector), `${selector} should not be on the start screen`);
    for (const closeButton of ['#closeOptions', '#leaveOptions']) {
      app.click('#openOptions');
      assert.deepEqual(visibleScreens(), ['#options']);
      for (const selector of OPTIONS) assert.ok(app.isVisible(selector), `${selector} should be in the options`);
      assert.equal(app.document.activeElement, app.find('#closeOptions'));
      app.click(closeButton);
      assert.deepEqual(visibleScreens(), ['#home']);
      assert.equal(app.document.activeElement, app.find('#openOptions'));
    }
    assert.equal(app.text('#closeOptions'), 'Listo');
  });

  it('keeps the names being written while the options are open', () => {
    app.write('#name0', 'Ana');
    app.click('#openOptions');
    app.click('#closeOptions');
    assert.equal(app.find('#name0').value, 'Ana');
  });

  it('shows the wins in their own view, with a way back', () => {
    app.click('#openOptions');
    app.click('#openWins');
    assert.deepEqual(visibleScreens(), ['#winsScreen']);
    assert.ok(app.isVisible('#wins'));
    assert.equal(app.document.activeElement, app.find('#leaveWins'));
    app.click('#leaveWins');
    assert.deepEqual(visibleScreens(), ['#options']);
    assert.ok(app.isVisible('#wins'));
    assert.equal(app.document.activeElement, app.find('#openWins'));
  });

  it('comes with everything on', () => {
    for (const id of SWITCHES) assert.ok(app.find(id).checked, `${id} should come on`);
    assert.deepEqual(['#look', '#reshuffle'].flatMap(pressed), ['Automático', '3 rondas']);
  });

  it('lists the buffs and debuffs, and a tap turns them off', () => {
    assert.deepEqual(app.texts('#buffs button span'), ['Avanzar', 'Supercohete', 'Burbuja']);
    assert.deepEqual(app.texts('#debuffs button span'), ['Retroceder', 'A dormir', 'Megatrampa']);
    const groupName = (selector) => app.find(selector).getAttribute('aria-label');
    assert.deepEqual([groupName('#buffs'), groupName('#debuffs')], ['Ayudas activas', 'Trampas activas']);
    assert.equal(app.findAll('.effect[aria-pressed=true]').length, 6, 'they all come on');
    app.click('[data-type=bubble]');
    app.click('[data-type=back] svg');
    assert.equal(app.findAll('.effect[aria-pressed=true]').length, 4);
    app.click('#start');
    const labels = app.texts('#reveal text');
    assert.equal(labels.length, 10, '7 that move ahead, the rocket, the sleep and the megadebuff');
    assert.ok(!labels.includes('') && !labels.some((text) => text.startsWith('−')));
  });

  it('turns a buff back on with another tap', () => {
    app.click('[data-type=bubble]');
    app.click('[data-type=bubble]');
    assert.equal(app.findAll('.effect[aria-pressed=true]').length, 6);
  });

  it('remembers every setting', () => {
    for (const id of SWITCHES) app.find(id).click();
    app.click('#look [data-value=light]');
    app.click('#level [data-value=hard]');
    app.click('#reshuffle [data-value="0"]');
    app.click('[data-type=sleep]');
    app = app.reload();
    for (const id of SWITCHES) assert.equal(app.find(id).checked, false, id);
    assert.deepEqual(['#look', '#level', '#reshuffle'].flatMap(pressed), ['Claro', 'Difícil', 'Nunca']);
    assert.equal(app.find('[data-type=sleep]').getAttribute('aria-pressed'), 'false');
  });

  it('changes between light and dark, and follows the device when set to system', () => {
    const isLight = () => app.document.documentElement.classList.contains('light');
    assert.ok(isLight());
    app.changeSystemTheme(true);
    assert.ok(!isLight());
    app.click('#look [data-value=light]');
    assert.ok(isLight());
    app.click('#look [data-value=dark]');
    app.changeSystemTheme(false);
    assert.ok(!isLight());
  });

  it('says so when the device cannot vibrate', () => {
    assert.ok(!app.isVisible('#noVibration'));
    app = openApp({ canVibrate: false });
    app.click('#openOptions');
    assert.ok(app.isVisible('#noVibration'));
    assert.ok(app.find('#vibrationBox').closest('label').contains(app.find('#noVibration')), 'the notice is inside the button');
    assert.deepEqual([app.find('#vibrationBox').checked, app.find('#vibrationBox').disabled], [false, true]);
  });

  it('shows who has won the most, and clears it with a second tap', () => {
    app.click('#openOptions');
    assert.ok(app.isVisible('#noWins') && !app.isVisible('#clear'));
    assert.equal(app.text('#noWins'), 'Aún no termina ninguna partida. Aquí verás quién gana más.');
    const date = new Date(2026, 4, 9).getTime();
    app = openApp({ wins: [{ winner: 'Luis', players: ['Ana', 'Luis'], date }, { winner: 'Ana', players: ['Ana', 'Sol'], date }, { winner: 'Ana', players: ['Ana', 'Luis'], date }] });
    app.click('#openOptions');
    assert.deepEqual(app.texts('#ranking span'), ['Ana', 'Luis', 'Sol']);
    assert.deepEqual(app.texts('#ranking div'), ['2de 3', '1de 2', '0de 1']);
    assert.equal(app.text('#lastWin'), 'Partidas ganadas y jugadas. La última la ganó Ana el 9 de mayo.');
    assert.equal(app.text('#clear'), 'Borrar la lista');
    app.click('#clear');
    assert.equal(app.text('#clear'), '¿Borrar todo? Toca otra vez');
    assert.equal(app.readWins().length, 3);
    app.click('#clear');
    assert.deepEqual(app.readWins(), []);
    assert.ok(app.isVisible('#noWins') && !app.isVisible('#clear'));
  });
});
