import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import { openApp } from './open-app.js';

const SETTINGS = ['#soundBox', '#vibrationBox', '#effectsBox', '#six', '#look', '#count', '#start'];
const GAME = ['#board', '#roll', '#list', '#quit'];

describe('setup screen', () => {
  let app;
  const names = () => app.findAll('#seats input').map((input) => input.value);
  const label = (index) => app.find(`#color${index}`).getAttribute('aria-label');
  const pressed = (selector) => app.texts(`${selector} [aria-pressed=true]`);
  const chooseThreePlayers = () => {
    app.click('#count button:nth-child(2)');
    for (const [index, name] of ['Ana', 'Luis', 'Sol'].entries()) app.write(`#name${index}`, name);
  };

  beforeEach(() => {
    mock.timers.enable({ apis: ['setTimeout', 'Date'] });
    app = openApp();
  });
  afterEach(() => mock.timers.reset());

  it('is apart from the match, and comes back when it is left', () => {
    const shows = (visible, hidden) => {
      for (const selector of visible) assert.ok(app.isVisible(selector), `${selector} should be seen`);
      for (const selector of hidden) assert.ok(!app.isVisible(selector), `${selector} should not be seen`);
    };
    shows(SETTINGS, GAME);
    for (const id of ['#soundBox', '#vibrationBox', '#effectsBox', '#six']) assert.ok(app.find(id).checked, `${id} should come on`);
    app.click('#start');
    shows(GAME, SETTINGS);
    app.click('#quit');
    shows(GAME, SETTINGS);
    assert.equal(app.text('#quit'), 'Toca otra vez para salir');
    app.click('#quit');
    shows(SETTINGS, GAME);
  });

  it('starts with two people and offers up to six', () => {
    assert.deepEqual(app.texts('#count button'), ['2', '3', '4', '5', '6']);
    assert.deepEqual(pressed('#count'), ['2']);
    app.click('#count button:last-child');
    assert.deepEqual(pressed('#count'), ['6']);
    assert.equal(app.findAll('.seat').length, 6);
    assert.equal(app.text('#start'), 'Empezar con 6 jugadores');
  });

  it('removes a player with the X until two are left', () => {
    assert.equal(app.findAll('#seats .leave').length, 0, 'with two there is no X');
    chooseThreePlayers();
    app.click('[aria-label="Borrar al jugador 2"]');
    assert.deepEqual(names(), ['Ana', 'Sol']);
    assert.equal(app.text('#start'), 'Empezar con 2 jugadores');
    assert.equal(app.findAll('#seats .leave').length, 0);
  });

  it('clears every name with a second tap, and keeps how many play', () => {
    chooseThreePlayers();
    app.write('#name1', '');
    app.click('#resetNames');
    assert.deepEqual(names(), ['Ana', '', 'Sol'], 'the first tap only asks');
    assert.equal(app.text('#resetNames'), '¿Seguro? Toca otra vez');
    app.click('#resetNames');
    assert.deepEqual(names(), ['', '', '']);
    assert.equal(app.text('#resetNames'), 'Borrar nombres');
  });

  it('forgets the first tap after a while', () => {
    chooseThreePlayers();
    app.click('#resetNames');
    mock.timers.tick(3500);
    assert.equal(app.text('#resetNames'), 'Borrar nombres');
    app.click('#resetNames');
    assert.deepEqual(names(), ['Ana', 'Luis', 'Sol']);
  });

  it('lets everyone choose a colour, swapping it if someone else has it', () => {
    assert.equal(label(0), 'Color del jugador 1: rojo');
    assert.equal(app.findAll('.palette').length, 0);
    app.click('#color0');
    app.click('.palette [aria-label="Rosado"]');
    assert.equal(label(0), 'Color del jugador 1: rosado');
    assert.equal(app.findAll('.palette').length, 0, 'the palette closes after choosing');
    app.click('#color0');
    app.click('.palette [aria-label="Azul, lo tiene el jugador 2"]');
    assert.deepEqual([label(0), label(1)], ['Color del jugador 1: azul', 'Color del jugador 2: rosado']);
    app.click('#start');
    assert.match(app.find('#pawns g:first-child').innerHTML, /#2563eb/);
  });

  it('closes the palette when its pawn is tapped again', () => {
    app.click('#color0 .pawn');
    assert.equal(app.findAll('.palette').length, 1);
    app.click('#color0 .pawn');
    assert.equal(app.findAll('.palette').length, 0);
  });

  it('writes a name as text, never as part of the page', () => {
    app.write('#name0', '<b>Ana</b>');
    app.click('#start');
    assert.equal(app.text('#list li span'), '<b>Ana</b>');
  });

  it('remembers the names, the colours and who the machine plays', () => {
    chooseThreePlayers();
    app.write('#kind2', 'cpu');
    app.click('#color0');
    app.click('.palette [aria-label="Gris"]');
    app = app.reload();
    assert.deepEqual(names(), ['Ana', 'Luis', 'Sol']);
    assert.equal(app.find('#kind2').value, 'cpu');
    assert.equal(label(0), 'Color del jugador 1: gris');
  });

  it('lists the buffs and debuffs, and a tap turns them off', () => {
    assert.deepEqual(app.texts('#buffs button span'), ['Avanzar', 'Supercohete', 'Burbuja']);
    assert.deepEqual(app.texts('#debuffs button span'), ['Retroceder', 'A dormir', 'Megadebuff']);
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
    for (const id of ['#soundBox', '#vibrationBox', '#effectsBox', '#six']) app.find(id).click();
    app.click('#look [data-value=light]');
    app.click('#level [data-value=hard]');
    app.click('#reshuffle [data-value="0"]');
    app.click('[data-type=sleep]');
    app = app.reload();
    for (const id of ['#soundBox', '#vibrationBox', '#effectsBox', '#six']) assert.equal(app.find(id).checked, false, id);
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
    assert.ok(app.isVisible('#noVibration'));
    assert.deepEqual([app.find('#vibrationBox').checked, app.find('#vibrationBox').disabled], [false, true]);
  });

  it('works where the browser blocks its storage', () => {
    app = openApp({ isStorageBlocked: true });
    app.click('#start');
    assert.ok(app.isVisible('#board'));
  });

  it('shows who has won the most, and clears it with a second tap', () => {
    assert.ok(app.isVisible('#noWins') && !app.isVisible('#clear'));
    const date = new Date(2026, 4, 9).getTime();
    app = openApp({ wins: [{ winner: 'Luis', players: ['Ana', 'Luis'], date }, { winner: 'Ana', players: ['Ana', 'Sol'], date }, { winner: 'Ana', players: ['Ana', 'Luis'], date }] });
    assert.deepEqual(app.texts('#ranking span'), ['Ana', 'Luis', 'Sol']);
    assert.deepEqual(app.texts('#ranking div'), ['2de 3', '1de 2', '0de 1']);
    assert.equal(app.text('#lastWin'), 'Victorias de partidas jugadas. La última la ganó Ana el 9 de mayo.');
    app.click('#clear');
    assert.equal(app.readWins().length, 3);
    app.click('#clear');
    assert.deepEqual(app.readWins(), []);
    assert.ok(app.isVisible('#noWins') && !app.isVisible('#clear'));
  });
});
