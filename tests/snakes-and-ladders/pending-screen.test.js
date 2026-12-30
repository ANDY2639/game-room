import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import { advance, advanceUntil, openApp, saveMatch } from './open-app.js';

const LONG_ENOUGH_TO_PLAY_MS = 10_000;

describe('pending match', () => {
  let app;
  const visibleScreens = () => ['#pending', '#home', '#game'].filter((selector) => app.isVisible(selector));
  const pendingRows = () => app.findAll('#pendingList li').map((row) => [row.querySelector('span'), row.querySelector('b')].map((node) => node.textContent));
  const savedMatch = (options) => {
    const table = saveMatch({ names: ['Ana', 'Luis', 'Sol'], positions: [12, 0, 34], ...options });
    return { ...table, game: { ...table.game, turn: 1 } };
  };

  beforeEach(() => mock.timers.enable({ apis: ['setTimeout', 'Date'] }));
  afterEach(() => mock.timers.reset());

  it('asks before going on, with everyone in the order of the standings and who plays next', () => {
    app = openApp({ table: savedMatch() });
    assert.deepEqual(visibleScreens(), ['#pending']);
    assert.equal(app.text('#pending h1'), 'Tienes una partida pendiente');
    assert.deepEqual(pendingRows(), [['Sol', 'Casilla 34'], ['Ana', 'Casilla 12'], ['Luis', 'Inicio']]);
    assert.equal(app.text('#pendingTurn'), 'Le toca a Luis');
    assert.equal(app.text('#pendingList .on span'), 'Luis');
    assert.match(app.find('#pendingList li .pawn').innerHTML, /#8b35c9/, 'Sol has the purple pawn');
    assert.equal(app.document.activeElement, app.find('#resume'));
  });

  it('shows who still wears a bubble', () => {
    const table = savedMatch();
    table.game.players[0].shield = true;
    app = openApp({ table });
    assert.deepEqual(app.texts('#pendingList .shielded span'), ['Ana']);
  });

  it('writes a name as text, never as part of the page', () => {
    app = openApp({ table: savedMatch({ names: ['<b>Ana</b>', 'Luis', 'Sol'] }) });
    assert.equal(pendingRows()[1][0], '<b>Ana</b>');
  });

  it('leads back to the home screen of the collection', () => {
    app = openApp({ table: savedMatch() });
    assert.equal(app.find('#pending .back-home').getAttribute('href'), '../../index.html');
  });

  it('runs nothing while it asks, not even the turn of the machine', async () => {
    const table = savedMatch({ computers: ['Luis'] });
    app = openApp({ table });
    await advance(LONG_ENOUGH_TO_PLAY_MS);
    assert.deepEqual(visibleScreens(), ['#pending']);
    assert.deepEqual(app.readTable(), table);
    assert.ok(!app.hasSounded());
    assert.deepEqual(app.vibrations, []);
  });

  it('does not start the count of a match nobody has thrown in', async () => {
    app = openApp({ table: saveMatch({ traps: { 3: { type: 'bonus', to: 7 } } }) });
    await advance(LONG_ENOUGH_TO_PLAY_MS);
    assert.ok(!app.hasSounded());
    app.click('#resume');
    assert.equal(app.text('#who'), '5');
  });

  it('goes on with the same positions, turn, board, buffs and debuffs', () => {
    const table = savedMatch({ jumps: { 7: 30 }, traps: { 50: { type: 'back', to: 45 } } });
    app = openApp({ table });
    app.click('#resume');
    assert.deepEqual(visibleScreens(), ['#game']);
    assert.equal(app.text('#who'), 'Luis');
    assert.deepEqual(app.texts('#list b'), ['Casilla 34', 'Casilla 12', 'Inicio']);
    assert.equal(app.findAll('#jumps .jump').length, 1);
    assert.deepEqual(app.readTable().game, table.game);
  });

  it('lets the machine play once the match goes on', async () => {
    app = openApp({ table: savedMatch({ computers: ['Luis'] }) });
    app.click('#resume');
    await advanceUntil(() => app.text('#who') === 'Sol');
    assert.equal(app.readTable().game.players[1].pos, 3);
  });

  it('starts a new one with the same names and colours, and forgets the saved match', () => {
    app = openApp({ table: savedMatch({ computers: ['Sol'] }) });
    app.click('#startNew');
    const showsSameTable = () => {
      assert.deepEqual(visibleScreens(), ['#home']);
      assert.deepEqual(app.findAll('#seats input').map((input) => input.value), ['Ana', 'Luis', 'Sol']);
      assert.equal(app.find('#color2').getAttribute('aria-label'), 'Color del jugador 3: morado');
      assert.equal(app.find('#kind2').value, 'cpu');
    };
    showsSameTable();
    assert.equal(app.readTable().game, null);
    app = app.reload();
    showsSameTable();
  });

  it('leaves out of the new one whoever had left before the pending match', () => {
    const table = savedMatch();
    const [ana, , sol] = table.game.players;
    app = openApp({ table: { ...table, game: { ...table.game, players: [ana, sol] } } });
    app.click('#startNew');
    assert.deepEqual(app.findAll('#seats input').map((input) => input.value), ['Ana', 'Sol']);
  });

  it('asks again next time if the page is closed before choosing', () => {
    app = openApp({ table: savedMatch() });
    const asked = pendingRows();
    app = app.reload();
    assert.deepEqual(visibleScreens(), ['#pending']);
    assert.deepEqual(pendingRows(), asked);
  });

  it('opens on the setup when there is no saved match', () => {
    app = openApp();
    assert.deepEqual(visibleScreens(), ['#home']);
  });

  it('opens a finished match on its result, without asking', () => {
    const table = saveMatch({ positions: [100, 20] });
    app = openApp({ table: { ...table, game: { ...table.game, winner: 0 } } });
    assert.deepEqual(visibleScreens(), ['#game']);
    assert.deepEqual([app.text('#turnLabel'), app.text('#who')], ['¡Ganó!', 'Ana']);
  });

  it('asks about a match saved by an older version', () => {
    const table = saveMatch({ positions: [1, 0] });
    const { jumps, traps, level, reshuffleEvery, rounds, ...oldGame } = table.game;
    app = openApp({ table: { ...table, game: { ...oldGame, players: oldGame.players.map(({ name, pos }) => ({ name, pos })) } } });
    assert.deepEqual(pendingRows(), [['Ana', 'Casilla 1'], ['Luis', 'Inicio']]);
    app.click('#resume');
    assert.equal(app.text('#who'), 'Ana');
  });
});
