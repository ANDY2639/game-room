import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { createWinScreen } from '../../www/games/parques/src/win-screen.js';
import { openPage } from './page.js';
import { setUp } from './table.js';

const NAMES = ['Sofía', 'Mateo', 'Abuela', '<b>Leo</b>'];

describe('end of a match of Parqués', () => {
  let page, screen, calls;
  const show = (count, winner = 0) => {
    const match = setUp(Array(count).fill([0, 0]), { winner });
    screen.show({ ...match, players: match.players.map((player, index) => ({ ...player, name: NAMES[index] })) });
  };
  const readTitle = () => page.findShown('h1')[0].textContent;
  const countRemoveButtons = () => page.findShown('li button').length;
  const hasHint = () => page.findShown('p').some(({ textContent }) => textContent === 'Toca la equis de quien ya se va.');

  beforeEach(() => {
    page = openPage();
    page.document.querySelector('[data-screen=win]').hidden = false;
    calls = [];
    screen = createWinScreen(page.document, {
      onRematch: (leaving) => calls.push(['rematch', leaving]),
      onNewMatch: (leaving) => calls.push(['new', leaving]),
    });
  });

  it('says who won and lists everyone, writing names as text', () => {
    show(4, 3);
    assert.equal(readTitle(), '¡Ganó <b>Leo</b>!');
    assert.deepEqual(page.readRows(), NAMES);
  });

  it('writes a long name smaller, so that it fits', () => {
    const isSmaller = () => page.findShown('h1')[0].hasAttribute('data-long');
    show(2);
    assert.ok(!isSmaller());
    const match = setUp([[0, 0], [0, 0]], { winner: 0 });
    screen.show({ ...match, players: match.players.map((player) => ({ ...player, name: 'Maximiliano Ma' })) });
    assert.ok(isSmaller());
  });

  it('takes away whoever leaves, down to two', () => {
    show(4);
    assert.ok(hasHint());
    page.tap('Quitar a Mateo');
    assert.deepEqual([page.readRows(), countRemoveButtons()], [['Sofía', 'Abuela', '<b>Leo</b>'], 3]);
    page.tap('Quitar a Sofía');
    assert.deepEqual([page.readRows(), countRemoveButtons(), hasHint()], [['Abuela', '<b>Leo</b>'], 0, false]);
    assert.equal(readTitle(), '¡Ganó Sofía!');
    page.tap('Revancha');
    page.tap('Nueva partida');
    assert.deepEqual(calls, [['rematch', [1, 0]], ['new', [1, 0]]]);
  });

  it('has everyone back in the next match it shows', () => {
    show(3);
    page.tap('Quitar a Mateo');
    show(3);
    assert.equal(page.readRows().length, 3);
    page.tap('Revancha');
    assert.deepEqual(calls, [['rematch', []]]);
  });

  it('leads back to the home screen', () => {
    show(2);
    assert.equal(page.findButton('Volver a la sala').getAttribute('href'), '../../index.html');
  });
});
