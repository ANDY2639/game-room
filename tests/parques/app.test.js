import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { startApp } from '../../www/games/parques/src/app.js';
import { openPage } from './page.js';
import { createRandom, setUp } from './table.js';

const MATCH_KEY = 'parques-match';
const SETTINGS_KEY = 'parques-settings';

describe('Parqués', () => {
  let page, played, isSilent, vibrations, matchScreens;

  const open = (saved = {}) => {
    page = openPage();
    const { window } = page;
    played = [];
    vibrations = [];
    matchScreens = [];
    window.matchMedia = () => Object.assign(new window.EventTarget(), { matches: true });
    window.navigator.vibrate = (pattern) => vibrations.push(pattern);
    window.scrollTo = () => {};
    for (const [key, value] of Object.entries(saved)) window.localStorage.setItem(key, JSON.stringify(value));
    startApp(window, {
      random: createRandom(7),
      sounds: {
        setMuted: (value) => { isSilent = value; },
        playHop: (index) => played.push(['hop', index]),
        playSoplo: () => played.push(['soplo']),
      },
      createMatchScreen(options) {
        const matchScreen = { ...options, isDestroyed: false };
        matchScreens.push(matchScreen);
        return { destroy: () => { matchScreen.isDestroyed = true; } };
      },
    });
  };
  const read = (key) => JSON.parse(page.window.localStorage.getItem(key));
  const reopen = () => open({ [MATCH_KEY]: read(MATCH_KEY), [SETTINGS_KEY]: read(SETTINGS_KEY) });
  const readScreen = () => page.findShown('[data-screen]').map(({ dataset }) => dataset.screen);
  const findSwitch = (label) => page.findShown('[role=switch]').find((button) => button.textContent.includes(label));
  const winMatch = () => {
    const { match, onWin } = matchScreens.at(-1);
    onWin({ ...match, winner: 0 });
  };
  const readNames = ({ players }) => players.map(({ name }) => name);

  beforeEach(() => open());

  it('opens on the start screen and goes to the options and back', () => {
    assert.deepEqual(readScreen(), ['setup']);
    for (const way of ['Listo', 'Volver a los jugadores']) {
      page.tap('Opciones');
      assert.deepEqual(readScreen(), ['options']);
      page.tap(way);
      assert.deepEqual(readScreen(), ['setup']);
    }
  });

  it('starts the match that was asked for', () => {
    page.tap('3');
    page.write('Nombre del jugador 1', 'Sofía');
    page.tap('Jugador 3: juega una persona. Toca para cambiar');
    page.tap('Opciones');
    findSwitch('Activar soplo').click();
    page.tap('Listo');
    page.tap('Empezar');
    const [{ container, match, settings }] = matchScreens;
    assert.deepEqual(readScreen(), ['match']);
    assert.equal(container, page.document.querySelector('[data-screen=match]'));
    assert.deepEqual(match.players.map(({ name, isMachine }) => [name, isMachine]), [['Sofía', false], ['Jugador 2', false], ['Jugador 3', true]]);
    assert.deepEqual([match.hasSoplo, settings.hasSoplo], [false, false]);
    assert.deepEqual(read(MATCH_KEY), match);
  });

  it('remembers everything chosen', () => {
    page.tap('5');
    page.write('Nombre del jugador 1', 'Sofía');
    page.findGroup('Fichas por color').querySelector('button').click();
    page.tap('Opciones');
    findSwitch('Vibración').click();
    page.tap('Claro');
    reopen();
    assert.deepEqual([page.readPressed('¿Cuántos juegan?'), page.readPressed('Fichas por color'), page.readRows()[0]], [['5'], ['2'], 'Sofía']);
    assert.ok(page.document.documentElement.classList.contains('parques-light'));
    page.tap('Opciones');
    assert.equal(findSwitch('Vibración').getAttribute('aria-checked'), 'false');
    assert.deepEqual(page.readPressed('Colores de la pantalla'), ['Claro']);
  });

  it('remembers the colours, and keeps them for the rematch and for a new match', () => {
    const pick = (turn, color) => {
      page.findShown('li button').find((button) => button.getAttribute('aria-label').startsWith(`Color del jugador ${turn}:`)).click();
      page.findShown('[role=dialog] button').find((button) => button.getAttribute('aria-label').startsWith(color)).click();
    };
    const readColors = ({ players }) => players.map(({ name, color }) => [name, color]);
    page.tap('3');
    for (const [index, name] of ['Ana', 'Beto', 'Caro'].entries()) page.write(`Nombre del jugador ${index + 1}`, name);
    pick(1, 'Azul');
    reopen();
    page.tap('Empezar');
    const everyone = [['Ana', 'blue'], ['Caro', 'red'], ['Beto', 'yellow']];
    assert.deepEqual(readColors(matchScreens[0].match), everyone);
    winMatch();
    page.tap('Revancha');
    assert.deepEqual(readColors(matchScreens[1].match), everyone);
    winMatch();
    page.tap('Quitar a Caro');
    page.tap('Nueva partida');
    page.tap('Empezar');
    assert.deepEqual(readColors(matchScreens[2].match), [['Ana', 'blue'], ['Beto', 'yellow']]);
  });

  it('changes the look at once', () => {
    page.tap('Opciones');
    page.tap('Claro');
    assert.ok(page.document.documentElement.classList.contains('parques-light'));
    page.tap('Oscuro');
    assert.ok(!page.document.documentElement.classList.contains('parques-light'));
  });

  it('gives a short buzz when the vibration is turned on, and none when it is off', () => {
    page.tap('Opciones');
    findSwitch('Vibración').click();
    assert.deepEqual(vibrations, []);
    findSwitch('Vibración').click();
    page.tap('Claro');
    assert.equal(vibrations.length, 1);
    page.tap('Listo');
    page.tap('Empezar');
    matchScreens[0].vibrate(90);
    assert.equal(vibrations.at(-1), 90);
  });

  it('gives the match a sound that can be silenced, and remembers it', () => {
    page.tap('Empezar');
    const { sound } = matchScreens[0];
    sound.play('soplo');
    sound.play('hop', 3);
    assert.deepEqual([played, sound.isMuted, isSilent], [[['soplo'], ['hop', 3]], false, false]);
    sound.toggleMute();
    assert.deepEqual([sound.isMuted, isSilent, read(SETTINGS_KEY).hasSound], [true, true, false]);
    reopen();
    assert.equal(isSilent, true);
  });

  describe('with a match left halfway', () => {
    const halfway = { ...setUp([[3, 20], [-1, 71], [71, 71]]), turn: 1 };
    halfway.players = halfway.players.map((player, index) => ({ ...player, name: ['Sofía', 'Mateo', 'Abuela'][index] }));

    beforeEach(() => open({ [MATCH_KEY]: halfway }));

    it('asks before anything runs, with everyone, their pawns in the star and whose turn it is', () => {
      assert.deepEqual([readScreen(), matchScreens], [['pending'], []]);
      assert.equal(page.findShown('h1')[0].textContent, 'Tienes una partida pendiente');
      assert.deepEqual(page.readRows(), ['Sofía', 'Mateo', 'Abuela']);
      assert.deepEqual(page.findShown('li').map((row) => row.querySelector('[data-progress]').textContent), ['0 de 2 en la estrella', '1 de 2 en la estrella', '2 de 2 en la estrella']);
      assert.ok(page.findShown('p').some(({ textContent }) => textContent === 'Le toca a Mateo'));
    });

    it('leaves its players, with their colours, at the start screen when it was saved before they could be chosen', () => {
      const old = { ...halfway, players: halfway.players.map((player, index) => ({ ...player, color: ['red', 'blue', 'yellow'][index] })) };
      const names = ['Sofía', 'Mateo', 'Abuela', '', '', ''];
      open({ [MATCH_KEY]: old, [SETTINGS_KEY]: { seats: names.map((name) => ({ name, isMachine: false })), playerCount: 3 } });
      page.tap('Empezar otra');
      assert.deepEqual(page.readRows(), ['Sofía', 'Abuela', 'Mateo']);
    });

    it('goes on where it was', () => {
      page.tap('Seguir');
      assert.deepEqual([readScreen(), matchScreens[0].match], [['match'], halfway]);
    });

    it('starts another one at the start screen, and forgets it', () => {
      page.tap('Empezar otra');
      assert.deepEqual([readScreen(), read(MATCH_KEY)], [['setup'], null]);
    });

    it('keeps each change of the match, for the next visit', () => {
      page.tap('Seguir');
      matchScreens[0].onChange({ ...halfway, turn: 2 });
      reopen();
      assert.deepEqual(readScreen(), ['pending']);
      page.tap('Seguir');
      assert.equal(matchScreens[0].match.turn, 2);
    });

    it('cuts off whatever was still sounding, until the match is open again', () => {
      page.tap('Seguir');
      matchScreens[0].onLeave();
      assert.equal(isSilent, true);
      page.tap('Seguir');
      assert.equal(isSilent, false);
    });

    it('offers it again after leaving it', () => {
      page.tap('Seguir');
      matchScreens[0].onChange({ ...halfway, turn: 2 });
      matchScreens[0].onLeave();
      assert.deepEqual([readScreen(), matchScreens[0].isDestroyed], [['pending'], true]);
      page.tap('Seguir');
      assert.equal(matchScreens[1].match.turn, 2);
    });
  });

  describe('at the end of a match', () => {
    beforeEach(() => {
      page.tap('4');
      for (const [index, name] of ['Sofía', 'Mateo', 'Abuela', 'Leo'].entries()) page.write(`Nombre del jugador ${index + 1}`, name);
      page.tap('Empezar');
      winMatch();
    });

    it('shows the winner, also on the next visit', () => {
      assert.deepEqual([readScreen(), matchScreens[0].isDestroyed], [['win'], true]);
      reopen();
      assert.deepEqual([readScreen(), page.findShown('h1')[0].textContent], [['win'], '¡Ganó Sofía!']);
    });

    it('plays again with whoever stays', () => {
      page.tap('Quitar a Mateo');
      page.tap('Revancha');
      const { match } = matchScreens[1];
      assert.deepEqual([readScreen(), readNames(match), match.winner], [['match'], ['Sofía', 'Abuela', 'Leo'], null]);
      assert.deepEqual(read(MATCH_KEY), match);
    });

    it('goes on taking players away in the match after that', () => {
      page.tap('Quitar a Sofía');
      page.tap('Revancha');
      winMatch();
      page.tap('Quitar a Leo');
      page.tap('Nueva partida');
      assert.deepEqual([readScreen(), page.readRows()], [['setup'], ['Mateo', 'Abuela']]);
    });

    it('starts from zero at the start screen, and forgets the match', () => {
      page.tap('Nueva partida');
      assert.deepEqual([readScreen(), read(MATCH_KEY)], [['setup'], null]);
      reopen();
      assert.deepEqual(readScreen(), ['setup']);
    });
  });
});
