import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import { randomFrom } from '../../www/games/snakes-and-ladders/src/boards.js';
import { advance, advanceUntil, openApp, resumeMatch, saveMatch } from './open-app.js';

const TURN_LIMIT_MS = 20_000;

describe('match', () => {
  let app;
  const isReady = () => !app.find('#roll').disabled;
  const ready = () => advanceUntil(isReady, TURN_LIMIT_MS);
  const turnOf = (name) => advanceUntil(() => app.text('#who') === name && isReady(), TURN_LIMIT_MS);
  const sign = (words) => advanceUntil(() => app.text('#shout').includes(words), TURN_LIMIT_MS);
  const rows = () => app.findAll('#list li').map((row) => [row.querySelector('span'), row.querySelector('b')].map((node) => node.textContent).join(' '));
  const marks = () => app.texts('#reveal text');
  const drawnJumps = () => app.find('#jumps').innerHTML;

  beforeEach(() => mock.timers.enable({ apis: ['setTimeout', 'Date'] }));
  afterEach(() => mock.timers.reset());

  it('shows whose turn it is and the cell of each player', async () => {
    app = resumeMatch({ table: saveMatch({ names: ['Ana', 'Jugador 2'] }) });
    assert.equal(app.text('#who'), 'Ana');
    app.click('#roll');
    await turnOf('Jugador 2');
    assert.deepEqual(rows(), ['Ana Casilla 3', 'Jugador 2 Inicio']);
    assert.equal(app.text('#log'), 'Ana sacó 3 y llegó a 3.');
  });

  it('locks the die while the pawn moves', async () => {
    app = resumeMatch({ table: saveMatch({ effects: true }) });
    app.click('#roll');
    app.click('#roll');
    assert.ok(app.find('#roll').disabled);
    await turnOf('Luis');
    assert.deepEqual(rows(), ['Ana Casilla 3', 'Luis Inicio']);
  });

  it('gives every match a new board, which changes when the planned round closes without moving the hidden ones', async () => {
    app = openApp({ random: randomFrom(7) });
    app.find('#effectsBox').click();
    app.find('#six').click();
    app.click('#level [data-value=hard]');
    app.click('#reshuffle [data-value="2"]');
    const hidden = () => Object.keys(app.readTable().game.traps);
    app.click('#start');
    await ready();
    const first = drawnJumps();
    const placed = hidden();
    assert.equal(app.findAll('#jumps .jump').length, 13);
    for (let turn = 0; turn < 3; turn += 1) {
      app.click('#roll');
      await ready();
    }
    assert.equal(drawnJumps(), first, 'does not change ahead of time');
    app.click('#roll');
    await sign('¡Todo cambia!');
    await ready();
    assert.notEqual(drawnJumps(), first, 'changes when the second round closes');
    const left = hidden();
    assert.ok(left.length >= placed.length - 4 && left.every((cell) => placed.includes(cell)), 'the buffs and debuffs do not move');
    const second = drawnJumps();
    app.click('#quit');
    app.click('#quit');
    app.click('#start');
    assert.notEqual(drawnJumps(), second, 'the new match has a new board');
  });

  it('hides the buffs, announces them on landing and then applies the ladder', async () => {
    const traps = { 3: { type: 'bonus', to: 7 }, 9: { type: 'back', to: 4 } };
    app = resumeMatch({ table: saveMatch({ jumps: { 7: 30 }, traps }) });
    await turnOf('Ana');
    assert.doesNotMatch(app.text('#board'), /ayuda|trampa|casilla/i);
    app.click('#roll');
    await sign('Avanzas 4 casillas');
    assert.match(app.text('#shout'), /¡Ayuda!/);
    await turnOf('Luis');
    assert.equal(rows()[0], 'Ana Casilla 30');
  });

  it('plays the whole journey of a turn when the effects are on', async () => {
    app = resumeMatch({ table: saveMatch({ jumps: { 7: 30 }, traps: { 3: { type: 'bonus', to: 7 } }, effects: true }) });
    await turnOf('Ana');
    app.click('#roll');
    await advanceUntil(() => app.texts('#pops .pop').includes('1'));
    await sign('Avanzas 4 casillas');
    await sign('¡Wiuuu!');
    await turnOf('Luis');
    assert.equal(rows()[0], 'Ana Casilla 30');
    assert.match(app.find('#pawns g').getAttribute('transform'), /^translate\(950 758\)/);
    assert.ok(app.vibrations.length >= 2);
  });

  it('slides down a snake', async () => {
    app = resumeMatch({ table: saveMatch({ positions: [40, 0], jumps: { 43: 18 }, effects: true }) });
    app.click('#roll');
    await sign('¡Ups!');
    await turnOf('Luis');
    assert.equal(rows()[0], 'Ana Casilla 18');
  });

  it('shows the bubble on the pawn, which bursts and saves it from a debuff', async () => {
    app = resumeMatch({ table: saveMatch({ traps: { 3: { type: 'bubble', to: 3 }, 6: { type: 'back', to: 1 } } }) });
    const wearing = () => app.findAll('#pawns .shielded').length;
    await turnOf('Ana');
    assert.equal(wearing(), 0);
    app.click('#roll');
    await sign('Te salva de la próxima trampa');
    await turnOf('Luis');
    assert.equal(wearing(), 1);
    assert.equal(app.findAll('#list .shielded').length, 1, 'it is on the list too');
    app.click('#roll');
    await turnOf('Ana');
    app.click('#roll');
    await sign('Retrocedes 5 casillas');
    await sign('Te protegió de la trampa');
    assert.equal(wearing(), 0, 'it bursts before the sign');
    await turnOf('Luis');
    assert.equal(rows()[0], 'Ana Casilla 6');
  });

  it('announces who loses the turn after falling asleep', async () => {
    app = resumeMatch({ table: saveMatch({ traps: { 3: { type: 'sleep', to: 3 } } }) });
    await turnOf('Ana');
    app.click('#roll');
    await sign('Pierdes tu próximo turno');
    await turnOf('Luis');
    app.click('#roll');
    await sign('Pierde el turno');
    await turnOf('Luis');
  });

  it('plays by itself when the machine has the turn', async () => {
    app = resumeMatch({ table: saveMatch({ computers: ['Luis'] }) });
    app.click('#roll');
    await advanceUntil(() => app.text('#who') === 'Luis');
    await advanceUntil(() => {
      const isLuisPlaying = app.text('#who') === 'Luis';
      if (isLuisPlaying) assert.ok(!isReady(), 'nobody throws for the machine');
      return !isLuisPlaying;
    });
    await turnOf('Ana');
    assert.deepEqual(rows(), ['Ana Casilla 3', 'Luis Casilla 3']);
  });

  it('shows the buffs and debuffs for five seconds, and then hides them', async () => {
    app = openApp();
    app.click('#start');
    const labels = marks();
    assert.equal(labels.length, 25);
    assert.equal(labels.filter((label) => label.startsWith('+')).length, 7);
    assert.ok(labels.includes('91') && labels.includes('1'), 'the two special ones');
    assert.equal(app.text('#who'), '5');
    assert.ok(app.find('#roll').disabled, 'nobody throws while they memorise');
    await advance(4500);
    assert.equal(marks().length, 25);
    assert.equal(app.text('#who'), '1');
    await advance(700);
    assert.deepEqual(marks(), []);
    assert.equal(app.text('#who'), 'Jugador 1');
    await advance(2000);
    assert.ok(isReady());
  });

  it('starts without the count when every buff and debuff is off', () => {
    app = openApp();
    for (const button of app.findAll('.effect')) button.click();
    app.click('#start');
    assert.equal(app.text('#who'), 'Jugador 1');
    assert.equal(marks().length, 0);
  });

  it('has no buttons to show or hide the buffs and debuffs', () => {
    app = openApp();
    assert.doesNotMatch(app.text('body'), /mostrar|ocultar/i);
    app.click('#start');
    assert.doesNotMatch(app.text('body'), /mostrar|ocultar/i);
  });

  it('counts again if the page is loaded again before the first throw, and goes on where it was afterwards', async () => {
    app = openApp();
    app.find('#effectsBox').click();
    app.click('#start');
    await advance(1200);
    app = app.reload();
    app.click('#resume');
    assert.equal(marks().length, 25);
    assert.equal(app.text('#who'), '5');
    await ready();
    app.click('#roll');
    await turnOf('Jugador 2');
    const played = rows();
    app = app.reload();
    app.click('#resume');
    assert.equal(marks().length, 0);
    assert.deepEqual(rows(), played);
    assert.equal(app.text('#who'), 'Jugador 2');
    assert.ok(isReady());
  });

  it('records the win, and shows the result with the history', async () => {
    app = resumeMatch({ table: saveMatch({ positions: [97, 0] }) });
    app.click('#roll');
    await advanceUntil(() => app.isVisible('#again'));
    assert.deepEqual([app.text('#turnLabel'), app.text('#who')], ['¡Ganó!', 'Ana']);
    assert.ok(!app.isVisible('#roll'));
    assert.deepEqual(app.readWins().map(({ winner, players }) => ({ winner, players })), [{ winner: 'Ana', players: ['Ana', 'Luis'] }]);
    assert.ok(app.find('#play').contains(app.find('#wins')));
    assert.deepEqual(app.texts('#ranking span'), ['Ana', 'Luis']);
    app.click('#quit');
    assert.ok(app.isVisible('#setup'), 'one tap is enough once it is over');
    assert.ok(!app.find('#play').contains(app.find('#wins')));
  });

  it('lets someone be taken out of the rematch with the X, and the next match keeps the rest', async () => {
    app = resumeMatch({ table: saveMatch({ names: ['Ana', 'Luis', 'Sol'], positions: [97, 97, 97] }) });
    assert.equal(app.findAll('#list button').length, 0, 'there is no X during the match');
    app.click('#roll');
    await advanceUntil(() => app.isVisible('#again'));
    app.click('[aria-label="Sacar a Luis de la revancha"]');
    assert.equal(app.text('#again'), 'Revancha con 2 jugadores');
    assert.deepEqual(app.findAll('#list button').map((button) => button.getAttribute('aria-label')), ['Devolver a Luis a la revancha'], 'with two nobody else can go');
    app.click('#again');
    await ready();
    assert.deepEqual(app.texts('#list span'), ['Ana', 'Sol']);
    app.click('#quit');
    app.click('#quit');
    assert.deepEqual(app.findAll('#seats input').map((input) => input.value), ['Ana', 'Sol']);
  });

  it('shows the wins under the result, and in the options once it is left or played again', async () => {
    app = resumeMatch({ table: saveMatch({ positions: [97, 0] }) });
    app.click('#roll');
    await advanceUntil(() => app.isVisible('#again'));
    assert.ok(app.isVisible('#wins'));
    app.click('#again');
    assert.ok(app.isVisible('#game') && !app.isVisible('#wins'));
    app.click('#quit');
    app.click('#quit');
    app.click('#openOptions');
    assert.deepEqual(app.texts('#ranking span'), ['Ana', 'Luis']);
    assert.ok(app.isVisible('#wins'));
  });

  it('never says buff or debuff to a player', async () => {
    const assertPlainWords = () => assert.doesNotMatch(app.allWords(), /buff/i);
    app = openApp();
    assertPlainWords();
    app = resumeMatch({ table: saveMatch({ traps: { 3: { type: 'bonus', to: 7 } } }) });
    assertPlainWords();
    await turnOf('Ana');
    app.click('#roll');
    await sign('¡Ayuda!');
    assertPlainWords();
  });

  it('leaves nothing of an abandoned match in the next one', async () => {
    app = resumeMatch({ table: saveMatch({ traps: { 3: { type: 'bonus', to: 60 } }, positions: [0, 1] }) });
    app.click('#roll');
    await sign('Avanzas');
    app.click('#quit');
    app.click('#quit');
    await advance(TURN_LIMIT_MS);
    assert.equal(app.readTable().game, null);
    app.click('#start');
    await ready();
    assert.deepEqual(rows(), ['Ana Inicio', 'Luis Inicio']);
  });

  it('opens a match saved by an older version', async () => {
    const table = saveMatch({ positions: [1, 0] });
    const { jumps, traps, level, reshuffleEvery, rounds, ...oldGame } = table.game;
    app = resumeMatch({ table: { ...table, game: oldGame } });
    app.click('#roll');
    await turnOf('Luis');
    assert.equal(rows()[0], 'Ana Casilla 25');
  });
});
