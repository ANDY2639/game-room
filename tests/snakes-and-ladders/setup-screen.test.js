import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import { openApp } from './open-app.js';

const SETUP = ['#count', '#seats', '#resetNames', '#level', '#start', '#openOptions'];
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
    shows(SETUP, GAME);
    app.click('#start');
    shows(GAME, SETUP);
    app.click('#quit');
    shows(GAME, SETUP);
    assert.equal(app.text('#quit'), 'Toca otra vez para salir');
    app.click('#quit');
    shows(SETUP, GAME);
  });

  it('starts with two people and offers up to six', () => {
    assert.deepEqual(app.texts('#count button'), ['2', '3', '4', '5', '6']);
    assert.deepEqual(pressed('#count'), ['2']);
    app.click('#count button:last-child');
    assert.deepEqual(pressed('#count'), ['6']);
    assert.equal(app.findAll('.seat').length, 6);
    assert.equal(app.text('#start'), 'Empezar');
  });

  it('removes a player with the X until two are left', () => {
    assert.equal(app.findAll('#seats .leave').length, 0, 'with two there is no X');
    chooseThreePlayers();
    app.click('[aria-label="Quitar al jugador 2"]');
    assert.deepEqual(names(), ['Ana', 'Sol']);
    assert.deepEqual(pressed('#count'), ['2']);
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
    assert.ok(!app.isVisible('#colorPicker'));
    app.click('#color0 .pawn');
    assert.equal(app.text('#colorPickerTitle'), 'Color del jugador 1');
    assert.equal(app.findAll('#swatches button').length, 10);
    app.click('#swatches [aria-label="Rosado"]');
    assert.equal(label(0), 'Color del jugador 1: rosado');
    assert.ok(!app.isVisible('#colorPicker'), 'the colours close after choosing');
    app.click('#color0');
    app.click('#swatches [aria-label="Azul, lo tiene el jugador 2"]');
    assert.deepEqual([label(0), label(1)], ['Color del jugador 1: azul', 'Color del jugador 2: rosado']);
    app.click('#start');
    assert.match(app.find('#pawns g:first-child').innerHTML, /#2563eb/);
  });

  it('shows the colours over the screen, leaving the rows as they were', () => {
    const rows = app.find('#seats').innerHTML;
    app.click('#color1');
    assert.equal(app.find('#seats').innerHTML, rows);
    assert.ok(!app.find('#home').contains(app.find('#colorPicker')));
    assert.deepEqual(app.findAll('#swatches [aria-pressed=true]').map((swatch) => swatch.getAttribute('aria-label')), ['Azul']);
    assert.equal(app.document.activeElement, app.find('#swatches [aria-pressed=true]'));
  });

  it('closes the colours with a tap outside or Escape, changing nothing', () => {
    const closeWith = (closeColors) => {
      app.click('#color1');
      closeColors();
      assert.ok(!app.isVisible('#colorPicker'));
      assert.equal(label(1), 'Color del jugador 2: azul');
      assert.equal(app.document.activeElement, app.find('#color1'));
    };
    closeWith(() => app.click('#colorPicker'));
    closeWith(() => app.press('Escape'));
    app.click('#color1');
    app.click('#colorPickerTitle');
    assert.ok(app.isVisible('#colorPicker'), 'a tap between the colours does not close them');
  });

  it('switches between a person and the machine with a tap', () => {
    const kind = () => [app.text('#kind1'), app.find('#kind1').getAttribute('aria-label')];
    app.write('#name1', 'Luis');
    assert.deepEqual(kind(), ['Persona', 'Ficha 2: juega una persona. Toca para cambiar']);
    app.click('#kind1 span');
    assert.deepEqual(kind(), ['Máquina', 'Ficha 2: juega la máquina. Toca para cambiar']);
    assert.equal(app.document.activeElement, app.find('#kind1'));
    assert.equal(app.find('#name1').value, 'Luis');
    assert.ok(app.readTable().seats[1].cpu);
    app.click('#kind1');
    assert.equal(kind()[0], 'Persona');
    assert.ok(!app.readTable().seats[1].cpu);
  });

  it('explains how to win and what the buttons of a row do', () => {
    assert.match(app.text('#home'), /Gana quien llega justo a 100\. Si te pasas, rebotas hacia atrás\./);
    assert.match(app.text('#home'), /Toca la ficha para cambiar su color\. Toca «Persona» para que juegue la máquina\./);
  });

  it('writes a name as text, never as part of the page', () => {
    app.write('#name0', '<b>Ana</b>');
    app.click('#start');
    assert.equal(app.text('#list li span'), '<b>Ana</b>');
  });

  it('remembers the names, the colours and who the machine plays', () => {
    chooseThreePlayers();
    app.click('#kind2');
    app.click('#color0');
    app.click('#swatches [aria-label="Gris"]');
    app = app.reload();
    assert.deepEqual(names(), ['Ana', 'Luis', 'Sol']);
    assert.equal(app.text('#kind2'), 'Máquina');
    assert.equal(label(0), 'Color del jugador 1: gris');
  });

  it('works where the browser blocks its storage', () => {
    app = openApp({ isStorageBlocked: true });
    app.click('#start');
    assert.ok(app.isVisible('#board'));
  });

});
