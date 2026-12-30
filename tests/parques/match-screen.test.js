import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import { JAIL } from '../../www/games/parques/src/board.js';
import { placePawns } from '../../www/games/parques/src/geometry.js';
import { createMatch } from '../../www/games/parques/src/match.js';
import { startRoll } from '../../www/games/parques/src/turn.js';
import { openMatchPage } from './match-page.js';
import { createPlayers, createRandom, findYellowProgress, giveShield, setUp, STAR } from './table.js';

const SAFE = 7;

describe('parques match', () => {
  let page;
  const open = (match, options) => { page = openMatchPage(match, options); };
  const getLastMatch = () => page.log.matches.at(-1);
  const readLastProgress = (player) => getLastMatch().players[player].pawns.map(({ progress }) => progress);

  // Where a pawn is drawn, against where the board has its place.
  function assertDrawnInPlace(match) {
    placePawns(match.players).forEach((places, player) => places.forEach(({ x, y }, pawn) => {
      const [drawnX, drawnY] = [...page.findPawn(match.players[player].name, pawn + 1).style.transform.matchAll(/\* (-?[\d.e-]+)\)/g)].map(([, value]) => Number(value));
      assert.ok(Math.hypot(drawnX - x, drawnY - y) < 0.2, `${player} ${pawn}`);
    }));
  }

  beforeEach(() => mock.timers.enable({ apis: ['setTimeout'] }));
  afterEach(() => {
    page.screen.destroy();
    mock.timers.reset();
  });

  describe('the table', () => {
    it('has a card for each player, with their pawns in jail and in the star, and whose turn it is', () => {
      open(giveShield(setUp([[JAIL, 5, 6], [STAR, STAR, 3], [JAIL, JAIL, STAR]]), 2, 2));
      assert.equal(page.readActiveName(), 'P0');
      assert.equal(page.readCard('P1'), 'P1 2 fichas en la meta');
      assert.equal(page.readCard('P2'), 'P2 2 fichas en la cárcel 1 ficha en la meta Escudo listo');
      assert.match(page.readActive(), /Te toca/);
    });

    it('puts every pawn in its place', () => {
      const match = setUp([[JAIL, 5, 5, 40], [JAIL, JAIL, 3, STAR]]);
      open(match);
      assertDrawnInPlace(match);
    });

    it('shows on the pawn itself that it has a shield', () => {
      open(giveShield(setUp([[5, 6], [3, 4]]), 1, 0));
      assert.match(page.findPawn('P1', 1).getAttribute('aria-label'), /con escudo/);
      assert.ok(page.findPawn('P1', 1).querySelector('[data-shield]'));
      assert.equal(page.findPawn('P1', 2).querySelector('[data-shield]'), null);
    });
  });

  describe('a roll', () => {
    it('is played by touching a pawn and one of the numbers beside it', async () => {
      open(setUp([[1, 20], [JAIL, JAIL]]));
      await page.roll(6, 3);
      assert.deepEqual(page.readActions(), []);
      await page.passUntilAsked('Toca una ficha');
      assert.deepEqual([page.readBubble(), page.readActions()], [[], []]);
      await page.tapPawn('P0', 2);
      assert.deepEqual([page.readBubble(), page.readActions()], [['3', '6', '9'], ['Mover 9', 'Mover 6', 'Mover 3']]);
      assert.match(page.readActive(), /¿Cuánto mueves\?/);
      await page.tapBubble(9);
      assert.deepEqual([page.readBubble(), readLastProgress(0)], [[], [1, 29]]);
      await page.passUntilRoll();
      assert.equal(page.readActiveName(), 'P1');
      assertDrawnInPlace(getLastMatch());
    });

    it('can be played with the buttons of the card, one die with each pawn', async () => {
      open(setUp([[1, 20], [JAIL, JAIL]]));
      await page.roll(6, 3);
      await page.passUntilAsked('Toca una ficha');
      await page.tapPawn('P0', 1);
      await page.press('Mover 6');
      await page.passUntilRoll();
      // The other die has a single way to be played: the game moves it.
      assert.deepEqual(readLastProgress(0), [SAFE, 23]);
    });

    it('lets the player change their mind about the pawn', async () => {
      open(setUp([[1, 20], [JAIL, JAIL]]));
      await page.roll(6, 3);
      await page.passUntilAsked('Toca una ficha');
      await page.tapPawn('P0', 1);
      await page.tapPawn('P0', 2);
      await page.tapBubble(9);
      assert.deepEqual(readLastProgress(0), [1, 29]);
    });

    it('plays by itself when there is nothing to choose', async () => {
      open(setUp([[3, JAIL], [JAIL, JAIL]]));
      await page.roll(6, 3);
      await page.passUntilRoll();
      assert.deepEqual([readLastProgress(0), page.readActiveName()], [[12, JAIL], 'P1']);
    });

    it('only lets the player move their own pawns that can move', async () => {
      open(setUp([[1, 20, JAIL], [5, 6, 7]]));
      await page.roll(6, 3);
      await page.passUntilAsked('Toca una ficha');
      const canTouch = (name) => [1, 2, 3].map((number) => !page.findPawn(name, number).disabled);
      assert.deepEqual([canTouch('P0'), canTouch('P1')], [[true, true, false], [false, false, false]]);
    });

    it('gives no hint: a possible capture looks like any other move', async () => {
      const looks = [];
      // The rival is on the square where the 9 lands, or on the one after.
      for (const rival of [findYellowProgress(29), findYellowProgress(30)]) {
        open(setUp([[1, 20], [rival, JAIL]]));
        await page.roll(6, 3);
        await page.passUntilAsked('Toca una ficha');
        await page.tapPawn('P0', 2);
        page.findPawn('P1', 1).remove();
        looks.push(page.container.innerHTML);
        page.screen.destroy();
      }
      assert.equal(looks[0], looks[1]);
    });

    it('never draws the board again', async () => {
      open(setUp([[3, JAIL], [JAIL, JAIL]]));
      const board = page.container.querySelector('svg[role=img]');
      const drawing = board.innerHTML;
      await page.roll(6, 3);
      await page.passUntilRoll();
      assert.equal(page.container.querySelector('svg[role=img]'), board);
      assert.equal(board.innerHTML, drawing);
    });

    it('is told to whoever cannot see it', async () => {
      open(setUp([[3, JAIL], [JAIL, JAIL]]));
      await page.roll(6, 3);
      await page.passUntil(() => page.readAnnouncement().includes('avanza'));
      assert.equal(page.readAnnouncement(), 'P0 avanza 9 casillas. Le toca a P1.');
    });

    it('has its numbers told as the dice stop', async () => {
      open(setUp([[1, 20], [JAIL, JAIL]]));
      await page.roll(6, 3);
      await page.passUntilAsked('Toca una ficha');
      assert.equal(page.readAnnouncement(), 'P0 sacó 6 y 3.');
    });

    it('with one die left to play a single die', async () => {
      open(setUp([[STAR - 1, STAR], [3, 4]]));
      assert.equal(page.container.querySelectorAll('[aria-current=true] [data-die]').length, 1);
    });

    it('that no pawn can play is lost, and says so', async () => {
      open(setUp([[STAR - 1, STAR - 2], [3, 4]]));
      await page.roll(6, 5);
      await page.passUntilAsked('No puedes mover');
      await page.passUntilRoll();
      assert.equal(page.readActiveName(), 'P1');
    });
  });

  describe('the dice on the card', () => {
    const readDice = () => [...page.container.querySelectorAll('[aria-current=true] [data-die]')].map((die) => die.getAttribute('aria-label'));
    const BLANK = ['Dado sin lanzar', 'Dado sin lanzar'];
    const tapDie = async () => {
      page.container.querySelector('[data-die]').dispatchEvent(new page.window.MouseEvent('click', { bubbles: true, detail: 1 }));
      await page.pass(50);
    };
    const countThrows = () => page.log.sounds.filter((name) => name === 'diceRoll').length;

    it('are thrown by touching them, once however fast they are touched', async () => {
      open(setUp([[1, 20], [JAIL, JAIL]]));
      const [die] = page.container.querySelectorAll('[data-die]');
      const touch = () => die.dispatchEvent(new page.window.MouseEvent('click', { bubbles: true, detail: 1 }));
      touch();
      touch();
      await page.pass(50);
      await tapDie();
      assert.equal(countThrows(), 1);
      await page.passUntil(() => getLastMatch().roll === null || /Toca una ficha|Quieres/.test(page.readActive()));
      await tapDie();
      assert.equal(countThrows(), 1);
    });

    it('are thrown by touching them when there is a single one', async () => {
      open(setUp([[STAR - 1, STAR], [3, 4]]));
      await tapDie();
      assert.deepEqual([countThrows(), readDice().length], [1, 1]);
    });

    it('do nothing in the turn of the machine, nor under a sign', async () => {
      const setUpCapture = () => setUp([[1, JAIL], [findYellowProgress(6), JAIL]]);
      const match = setUpCapture();
      match.players[0].isMachine = true;
      open(match);
      await tapDie();
      assert.equal(countThrows(), 0);
      page.screen.destroy();
      open(setUpCapture());
      await page.roll(2, 3);
      await page.passUntilSign();
      await tapDie();
      assert.equal(countThrows(), 1);
    });

    it('are not one more button for a screen reader', () => {
      open(setUp([[1, 20], [JAIL, JAIL]]));
      assert.deepEqual(page.readActions(), ['Lanzar']);
      assert.equal(page.container.querySelector('[data-die]').getAttribute('role'), 'img');
    });

    it('keep the last throw between the tries and in the extra rolls, and go blank for the next player', async () => {
      open(setUp([[JAIL, JAIL], [3, JAIL]]));
      assert.deepEqual(readDice(), BLANK);
      await page.roll(1, 2);
      await page.passUntilRoll();
      assert.deepEqual(readDice(), ['Dado: 1', 'Dado: 2']);
      await page.roll(4, 4);
      await page.passUntilRoll();
      assert.deepEqual([page.readActiveName(), readDice()], ['P0', ['Dado: 4', 'Dado: 4']]);
      await page.roll(6, 3);
      await page.passUntilAsked('Toca una ficha');
      await page.tapPawn('P0', 1);
      await page.tapBubble(9);
      await page.passUntilRoll();
      assert.deepEqual([page.readActiveName(), readDice()], ['P1', BLANK]);
    });

    it('stay in sight for a while after the last throw of a turn', async () => {
      open({ ...setUp([[JAIL, JAIL], [3, JAIL]]), jailTries: 2 });
      await page.roll(1, 2);
      await page.passUntilAsked('No es doble');
      await page.pass(1500);
      assert.deepEqual([page.readActiveName(), readDice()], ['P0', ['Dado: 1', 'Dado: 2']]);
      await page.passUntilRoll();
      assert.deepEqual([page.readActiveName(), readDice()], ['P1', BLANK]);
    });

    it('show the last throw of a turn that goes on later, softer than one still to be played', async () => {
      open({ ...setUp([[1, 20], [JAIL, JAIL]]), lastDice: [5, 2] });
      const isOld = () => page.container.querySelector('[data-die]').parentElement.hasAttribute('data-old');
      assert.deepEqual([readDice(), isOld()], [['Dado: 5', 'Dado: 2'], true]);
      await page.roll(6, 3);
      await page.passUntilAsked('Toca una ficha');
      assert.equal(isOld(), false);
    });
  });

  describe('jail', () => {
    it('gives three tries, and says which one it is', async () => {
      open(setUp([[JAIL, JAIL], [3, 4]]));
      for (const attempt of [1, 2, 3]) {
        await page.passUntilRoll();
        assert.match(page.readActive(), new RegExp(`Intento ${attempt} de 3`));
        await page.roll(1, 2);
      }
      await page.passUntilRoll();
      assert.equal(page.readActiveName(), 'P1');
    });

    it('opens with a double, which also gives another roll', async () => {
      open(setUp([[JAIL, JAIL], [3, 4]]));
      await page.roll(4, 4);
      await page.passUntilAsked('¡Doble!');
      await page.passUntilRoll();
      assert.deepEqual([page.readActiveName(), readLastProgress(0)], ['P0', [0, 0]]);
      assert.match(page.readActive(), /¡Doble! Vuelves a tirar/);
      assert.ok(page.log.sounds.includes('double'));
    });
  });

  describe('a double 1', () => {
    beforeEach(async () => {
      open(setUp([[1, 20], [JAIL, JAIL]]));
      await page.roll(1, 1);
      await page.passUntilAsked('¿Quieres jugar 2 o 21?');
    });

    it('asks before anything else', async () => {
      assert.deepEqual(page.readActions(), ['2 Con una o dos fichas', '21 Con una sola ficha']);
      assert.ok(page.findPawn('P0', 1).disabled);
    });

    it('played as 2 is like any other roll', async () => {
      await page.press('2 Con una o dos fichas');
      await page.tapPawn('P0', 1);
      assert.deepEqual(page.readBubble(), ['1', '2']);
      await page.tapBubble(2);
      assert.deepEqual(readLastProgress(0), [3, 20]);
    });

    it('played as 21 is one leap of a single pawn', async () => {
      await page.press('21 Con una sola ficha');
      await page.tapPawn('P0', 1);
      assert.deepEqual(page.readBubble(), ['21']);
      await page.tapBubble(21);
      await page.passUntilSign();
      assert.equal(page.readSign(), '¡21!');
      assert.ok(page.log.sounds.includes('leap') && !page.log.sounds.includes('hop'));
      await page.passUntilRoll();
      assert.deepEqual([readLastProgress(0), page.readActiveName()], [[22, 20], 'P0']);
      assertDrawnInPlace(getLastMatch());
    });
  });

  describe('what happens on the board', () => {
    const setUpCapture = () => setUp([[1, JAIL], [findYellowProgress(6), JAIL]]);

    it('shows a capture first and its sign after, and then gives the roll', async () => {
      open(setUpCapture());
      await page.roll(2, 3);
      await page.passUntil(() => page.log.sounds.includes('explosion'));
      assert.equal(page.readSign(), null);
      await page.passUntilSign();
      assert.match(page.readSign(), /¡Pum! P0 mató a P1 ¡Vuelves a tirar!/);
      assert.equal(page.readCard('P1'), 'P1 2 fichas en la cárcel');
      await page.passUntilRoll();
      assert.deepEqual([page.readSign(), page.readActiveName()], [null, 'P0']);
      assertDrawnInPlace(getLastMatch());
      assert.ok(page.log.buzzes.length > 0);
    });

    it('keeps the sign long enough to read it, and a tap takes it away', async () => {
      open(setUpCapture());
      await page.roll(2, 3);
      await page.passUntilSign();
      await page.pass(2000);
      assert.ok(page.readSign());
      page.container.querySelector('[data-sign]').click();
      await page.pass(50);
      assert.equal(page.readSign(), null);
    });

    it('blows the pawn that did not capture', async () => {
      open({ ...setUp([[1, 20], [findYellowProgress(6), JAIL]]), hasSoplo: true });
      await page.roll(2, 3);
      await page.passUntilAsked('Toca una ficha');
      await page.tapPawn('P0', 2);
      await page.press('Mover 5');
      await page.passUntilSign();
      assert.match(page.readSign(), /¡Soplo!.*P0, no mataste a P1/);
      assert.ok(page.log.sounds.includes('soplo'));
      await page.passUntilRoll();
      assert.deepEqual([readLastProgress(0), page.readActiveName()], [[JAIL, 25], 'P1']);
      assertDrawnInPlace(getLastMatch());
    });

    for (const [effect, title, progress, next] of [
      [{ type: 'shield' }, '¡Escudo!', 6, 'P1'],
      [{ type: 'booster', distance: 3 }, '¡Impulso!', 9, 'P1'],
      [{ type: 'extra-roll' }, '¡Tira otra vez!', 6, 'P0'],
      [{ type: 'mine', distance: 3 }, '¡Mina!', 3, 'P1'],
      [{ type: 'sleep' }, '¡A dormir!', 6, 'P1'],
      [{ type: 'jail' }, '¡A la cárcel!', JAIL, 'P1'],
      [{ type: 'golden-dice' }, '¡Dado dorado!', 6, 'P1'],
      [{ type: 'swap' }, '¡Cambio de lugar!', 6, 'P1'],
      [{ type: 'rocket' }, '¡Supercohete!', 63, 'P1'],
      [{ type: 'freeze' }, '¡Ficha congelada!', 6, 'P1'],
      [{ type: 'bad-dice' }, '¡Dado malo!', 6, 'P1'],
      [{ type: 'exit' }, '¡A la salida!', 0, 'P1'],
    ]) {
      it(`tells what was hidden: ${title}`, async () => {
        open(setUp([[1, JAIL], [30, JAIL]], { effects: { 6: effect } }));
        await page.roll(2, 3);
        await page.passUntilSign();
        assert.ok(page.readSign().startsWith(title), page.readSign());
        await page.passUntilRoll();
        assert.deepEqual([readLastProgress(0)[0], page.readActiveName()], [progress, next]);
        assertDrawnInPlace(getLastMatch());
      });
    }

    it('flies with the rocket and slides back to the exit without hopping on the squares', async () => {
      for (const [type, sound] of [['rocket', 'rocket'], ['exit', 'return']]) {
        open(setUp([[1, JAIL], [30, JAIL]], { effects: { 6: { type } } }));
        await page.roll(2, 3);
        await page.passUntil(() => page.log.sounds.includes(sound));
        const countHops = () => page.log.sounds.filter((name) => name === 'hop').length;
        assert.equal(countHops(), 5);
        await page.passUntilRoll();
        assert.equal(countHops(), 5);
        assert.equal(page.findPawn('P0', 1).querySelector('[data-rocket]'), null);
        page.screen.destroy();
      }
    });

    it('swaps the two pawns on the board', async () => {
      open(setUp([[1, JAIL], [findYellowProgress(20), JAIL]], { effects: { 6: { type: 'swap' } } }));
      await page.roll(2, 3);
      await page.passUntilSign();
      assert.match(page.readSign(), /Cambias con P1/);
      await page.passUntilRoll();
      assert.deepEqual([readLastProgress(0)[0], readLastProgress(1)[0]], [20, findYellowProgress(6)]);
      assertDrawnInPlace(getLastMatch());
    });

    it('shows a frozen pawn to everyone, until its turn is over', async () => {
      open(setUp([[1, JAIL], [30, JAIL]], { effects: { 6: { type: 'freeze' } } }));
      await page.roll(2, 3);
      await page.passUntilRoll();
      const isFrozen = () => Boolean(page.findPawn('P0', 1).querySelector('[data-ice]'));
      assert.ok(isFrozen());
      assert.match(page.findPawn('P0', 1).getAttribute('aria-label'), /congelada/);
      assert.match(page.readCard('P0'), /Ficha congelada/);
      await page.roll(1, 2);
      await page.passUntilRoll();
      assert.equal(page.readActiveName(), 'P0');
      await page.roll(1, 2);
      await page.passUntilRoll();
      assert.deepEqual([page.readActiveName(), readLastProgress(0), isFrozen()], ['P1', [6, JAIL], false]);
    });

    it('shows whose next dice are golden or bad', async () => {
      const match = setUp([[1, 20], [30, JAIL]]);
      match.players[0].nextDice = 'golden';
      match.players[1].nextDice = 'bad';
      open(match);
      const listKinds = () => [...page.container.querySelectorAll('[data-die]')].map((die) => die.dataset.kind);
      assert.match(page.readCard('P1'), /Dado malo/);
      assert.match(page.readActive(), /¡Dado dorado!/);
      assert.deepEqual(listKinds(), ['golden', 'golden']);
      await page.roll(1, 6);
      assert.deepEqual(getLastMatch().roll.dice, [4, 6]);
      await page.passUntilAsked('Toca una ficha');
      assert.deepEqual(listKinds(), ['golden', 'golden']);
      assert.equal(getLastMatch().players[0].nextDice, null);
    });

    it('shows the shield that stops a capture, and both pawns stay', async () => {
      open(giveShield(setUpCapture(), 1, 0));
      assert.match(page.readCard('P1'), /Escudo listo/);
      await page.roll(2, 3);
      await page.passUntilSign();
      assert.match(page.readSign(), /¡Se salvó! El escudo salvó a P1/);
      await page.passUntilRoll();
      assert.doesNotMatch(page.readActive(), /Escudo listo/);
      assert.equal(page.findPawn('P1', 1).querySelector('[data-shield]'), null);
      assertDrawnInPlace(getLastMatch());
    });

    it('says who is asleep and loses the turn', async () => {
      const match = setUp([[1, JAIL], [30, JAIL]]);
      match.players[1].isAsleep = true;
      open(match);
      await page.roll(2, 3);
      await page.passUntilAsked('Pierdes el turno');
      assert.equal(page.readActiveName(), 'P1');
      await page.passUntilRoll();
      assert.equal(page.readActiveName(), 'P0');
    });

    it('celebrates a pawn in the star with another roll', async () => {
      open(setUp([[STAR - 5, 3], [JAIL, JAIL]]));
      await page.roll(2, 3);
      await page.passUntilAsked('Toca una ficha');
      await page.tapPawn('P0', 1);
      await page.press('Mover 5');
      await page.passUntilRoll();
      assert.ok(page.log.sounds.includes('star'));
      assert.match(page.readActive(), /P0.*Vuelves a tirar/);
    });
  });

  describe('the end', () => {
    it('comes once, after the celebration', async () => {
      open(setUp([[STAR - 5, STAR], [JAIL, JAIL]]));
      await page.roll(2, 3);
      await page.passUntil(() => page.log.sounds.includes('victory'));
      assert.equal(getLastMatch().winner, 0);
      assert.deepEqual(page.log.wins, []);
      await page.pass(10_000);
      assert.deepEqual(page.log.wins, [getLastMatch()]);
    });

    it('is reached by a match of machines alone, without anyone touching anything', async () => {
      const random = createRandom(4);
      open(createMatch({ players: createPlayers(3, { isMachine: true }), pawnCount: 2, hasSoplo: true, hasEffects: true, disabledEffects: [] }, random));
      assert.match(page.readActive(), /P0/);
      assert.equal(page.findButton('Lanzar'), undefined);
      for (let turn = 0; turn < 3000 && !page.log.wins.length; turn += 1) await page.pass(1000);
      assert.equal(page.log.wins.length, 1);
      assertDrawnInPlace(page.log.wins[0]);
    });
  });

  describe('leaving and coming back', () => {
    it('goes on in the middle of a roll', async () => {
      const { match } = startRoll(setUp([[1, 20], [JAIL, JAIL]]), [6, 3]);
      open(match);
      await page.passUntilAsked('Toca una ficha');
      assert.deepEqual([...page.container.querySelectorAll('[data-die]')].map((die) => die.getAttribute('aria-label')), ['Dado: 6', 'Dado: 3']);
      await page.tapPawn('P0', 1);
      assert.deepEqual(page.readBubble(), ['3', '6', '9']);
    });

    it('keeps the roll as soon as it is thrown, so that nobody can throw it again', async () => {
      open(setUp([[1, 20], [JAIL, JAIL]]));
      await page.roll(6, 3);
      assert.deepEqual(getLastMatch().roll.dice, [6, 3]);
    });

    it('leaves with the back button', async () => {
      open(setUp([[1, 20], [JAIL, JAIL]]));
      await page.press('Salir de la partida');
      assert.equal(page.log.leaves, 1);
    });

    it('stops everything, whatever was happening', async () => {
      for (const time of [100, 900, 1800, 2700, 3600, 4500]) {
        open(setUp([[1, JAIL], [findYellowProgress(6), JAIL]], { effects: {} }));
        await page.roll(2, 3);
        await page.pass(time);
        page.screen.destroy();
        const { sounds, matches } = page.log;
        const counts = [sounds.length, matches.length];
        await page.pass(20_000);
        assert.deepEqual([sounds.length, matches.length, page.log.wins.length, page.container.childElementCount], [...counts, 0, 0]);
      }
    });
  });

  describe('sound and movement', () => {
    it('can be muted during the match', async () => {
      open(setUp([[1, 20], [JAIL, JAIL]]));
      await page.press('Silenciar');
      assert.equal(page.sound.isMuted, true);
      await page.press('Activar el sonido');
      assert.equal(page.sound.isMuted, false);
    });

    it('moves nothing for whoever asks for less movement, and still tells the same', async () => {
      open(setUp([[1, JAIL], [findYellowProgress(6), JAIL]]), { isStill: true });
      await page.roll(2, 3);
      await page.passUntilSign();
      assert.match(page.readSign(), /¡Pum!/);
      await page.passUntilRoll();
      assert.equal(page.log.animations, 0);
      assertDrawnInPlace(getLastMatch());
    });
  });
});
