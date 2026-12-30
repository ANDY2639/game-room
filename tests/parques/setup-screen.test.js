import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { createSettings } from '../../www/games/parques/src/settings.js';
import { createSetupScreen } from '../../www/games/parques/src/setup-screen.js';
import { openPage } from './page.js';

describe('start of Parqués', () => {
  let page, settings, startCount;

  beforeEach(() => {
    page = openPage();
    page.document.querySelector('[data-screen=setup]').hidden = false;
    settings = createSettings();
    startCount = 0;
    const screen = createSetupScreen(page.document, {
      onChange(change) {
        settings = { ...settings, ...change };
        screen.render(settings);
      },
      onStart: () => { startCount += 1; },
    });
    screen.render(settings);
  });

  const findKind = (name) => page.findShown('li button').find((button) => button.getAttribute('aria-label').startsWith(`${name}:`));
  const readPreview = () => page.document.querySelector('[data-preview]').innerHTML;
  const readBoardName = () => page.document.querySelector('[data-board-name]').textContent;

  it('offers from two to six players, with a row for each one', () => {
    const group = page.findGroup('¿Cuántos juegan?');
    assert.deepEqual([...group.children].map(({ textContent }) => textContent), ['2', '3', '4', '5', '6']);
    assert.deepEqual([page.readPressed('¿Cuántos juegan?'), page.readRows()], [['2'], ['Jugador 1', 'Jugador 2']]);
    for (const button of group.children) {
      button.click();
      assert.equal(settings.playerCount, Number(button.textContent));
      assert.equal(page.readRows().length, settings.playerCount);
      assert.deepEqual(page.readPressed('¿Cuántos juegan?'), [button.textContent]);
    }
  });

  it('keeps the name of each player while others come and go', () => {
    page.write('Nombre del jugador 2', 'Mateo');
    page.tap('4');
    page.tap('2');
    assert.deepEqual(page.readRows(), ['Jugador 1', 'Mateo']);
    assert.equal(settings.seats[1].name, 'Mateo');
  });

  it('does not take the field away from whoever is writing', () => {
    const field = page.document.querySelector('[aria-label="Nombre del jugador 1"]');
    field.focus();
    page.write('Nombre del jugador 1', 'So');
    assert.equal(page.document.activeElement, field);
  });

  it('switches between a person and the machine', () => {
    page.write('Nombre del jugador 2', 'Mateo');
    const kind = findKind('Mateo');
    assert.deepEqual([kind.textContent.trim(), kind.getAttribute('aria-label')], ['Persona', 'Mateo: juega una persona. Toca para cambiar']);
    kind.click();
    assert.deepEqual([kind.textContent.trim(), kind.getAttribute('aria-label')], ['Máquina', 'Mateo: juega una máquina. Toca para cambiar']);
    assert.deepEqual(settings.seats.slice(0, 2).map(({ isMachine }) => isMachine), [false, true]);
    kind.click();
    assert.ok(!settings.seats[1].isMachine);
  });

  describe('the colours', () => {
    const findColorButton = (turn) => page.findShown('li button').find((button) => button.getAttribute('aria-label').startsWith(`Color del jugador ${turn}:`));
    const readColors = () => page.findShown('li').map((row) => row.querySelector('button').getAttribute('aria-label').match(/: (\S+)\./)[1]);
    const listPalette = () => page.findShown('[role=dialog] button').map((button) => button.getAttribute('aria-label'));
    const choose = (turn, color) => {
      findColorButton(turn).click();
      page.findShown('[role=dialog] button').find((button) => button.getAttribute('aria-label').startsWith(color)).click();
    };
    const writeNames = (...names) => names.forEach((name, index) => page.write(`Nombre del jugador ${index + 1}`, name));

    it('are the ones of the board in use, and say who has them', () => {
      findColorButton(1).click();
      assert.deepEqual(listPalette(), ['Rojo', 'Verde', 'Amarillo, lo tiene el jugador 2', 'Azul']);
      page.document.dispatchEvent(new page.window.KeyboardEvent('keydown', { key: 'Escape' }));
      assert.deepEqual([listPalette(), page.document.activeElement], [[], findColorButton(1)]);
      page.tap('6');
      findColorButton(1).click();
      assert.equal(listPalette().length, 6);
    });

    it('put the players in the order of their turns, player 1 first, each with their name and who plays', () => {
      page.tap('3');
      writeNames('Ana', 'Beto', 'Caro');
      page.findShown('li button').find((button) => button.getAttribute('aria-label').startsWith('Beto:')).click();
      assert.deepEqual([page.readRows(), readColors()], [['Ana', 'Beto', 'Caro'], ['rojo', 'amarillo', 'azul']]);
      choose(1, 'Azul');
      assert.deepEqual([page.readRows(), readColors()], [['Ana', 'Caro', 'Beto'], ['azul', 'rojo', 'amarillo']]);
      assert.match(findKind('Beto').getAttribute('aria-label'), /máquina/);
      page.write('Nombre del jugador 2', 'Carolina');
      assert.deepEqual(page.readRows(), ['Ana', 'Carolina', 'Beto']);
    });

    it('leave the focus on the row that was touched, wherever it goes', () => {
      page.tap('4');
      writeNames('Ana', 'Beto', 'Caro', 'Dani');
      choose(2, 'Azul');
      assert.deepEqual(page.readRows(), ['Ana', 'Dani', 'Caro', 'Beto']);
      assert.equal(page.document.activeElement, findColorButton(4));
    });

    it('stay with whoever is still there when the number of players changes', () => {
      page.tap('4');
      writeNames('Ana', 'Beto', 'Caro', 'Dani');
      choose(1, 'Azul');
      page.tap('6');
      const [names, colors] = [page.readRows(), readColors()];
      assert.deepEqual([colors[names.indexOf('Ana')], colors[names.indexOf('Beto')], names[0]], ['azul', 'verde', 'Ana']);
      assert.equal(new Set(colors).size, 6);
    });

    it('change the board shown', () => {
      const board = readPreview();
      choose(2, 'Verde');
      assert.notEqual(readPreview(), board);
    });

    it('close the palette with a touch outside, changing nothing', () => {
      findColorButton(1).click();
      page.findShown('[role=dialog]')[0].click();
      assert.deepEqual([listPalette(), readColors()], [[], ['rojo', 'amarillo']]);
    });
  });

  it('offers two, three or four pawns', () => {
    assert.deepEqual(page.readPressed('Fichas por color'), ['4']);
    page.findGroup('Fichas por color').querySelector('button').click();
    assert.deepEqual([settings.pawnCount, page.readPressed('Fichas por color')], [2, ['2']]);
  });

  it('shows the board that goes with the players and the pawns', () => {
    const board = readPreview();
    assert.match(board, /^<svg/);
    assert.equal(readBoardName(), 'Tablero para cuatro');
    page.findGroup('Fichas por color').querySelector('button').click();
    assert.notEqual(readPreview(), board);
    page.tap('5');
    assert.equal(readBoardName(), 'Tablero para seis');
  });

  it('starts, and leads back to the home screen', () => {
    page.tap('Empezar');
    assert.equal(startCount, 1);
    assert.equal(page.findButton('Volver a la sala').getAttribute('href'), '../../index.html');
  });
});
