// A match on the screen: it asks for each roll and each move, plays them with the rules and tells what happens.
import { element } from '../../../shared/dom.js';
import { drawIcon } from './icons.js';
import { chooseMachineMove } from './machine.js';
import { countDice, DIE_FACES, findSpecialDice, rollDice } from './match.js';
import { DICE_REST_MS, DOUBLE_REST_MS, DIE_FACE_COUNT, DIE_FACE_MS, MACHINE_MOVE_MS, MACHINE_ROLL_MS } from './match-timing.js';
import { isMotionReduced } from './motion.js';
import { createPace } from './pace.js';
import { createPlayerCards } from './player-cards.js';
import { createTable } from './table.js';
import { createTurnChoice } from './turn-choice.js';
import { createTurnPlayback } from './turn-playback.js';
import { describeRollPrompt, describeThrow, DOUBLE_HEADLINE } from './turn-words.js';
import { findAutomaticMove, playMove, startRoll } from './turn.js';
import { describeEvents } from './wording.js';

const DOUBLE_BUZZ = [30, 40, 30];
// What the card says about an event that has no sign.
const EVENT_NEWS = { 'jail-try': 'No es doble', 'no-move': 'No puedes mover', 'turn-skipped': 'Pierdes el turno' };

const isDouble = ([first, second]) => first === second;
const createBlankDice = (match) => Array(countDice(match)).fill(null);
// Until the next throw, the dice on the table are the last ones of the turn.
const describeDice = (match) => ({
  dice: match.lastDice ?? createBlankDice(match), isOldThrow: Boolean(match.lastDice), diceKind: findSpecialDice(match),
});

function createNavigation(document, { sound, onLeave }) {
  const backButton = element(document, 'button', { className: 'parques-nav', type: 'button', 'aria-label': 'Salir de la partida', 'data-nav': 'back' });
  const muteButton = element(document, 'button', { className: 'parques-nav', type: 'button', 'data-nav': 'sound' });
  const drawMute = () => {
    muteButton.innerHTML = drawIcon(sound.isMuted ? 'muted' : 'sound');
    muteButton.setAttribute('aria-label', sound.isMuted ? 'Activar el sonido' : 'Silenciar');
  };
  backButton.innerHTML = drawIcon('back');
  drawMute();
  backButton.addEventListener('click', () => onLeave());
  muteButton.addEventListener('click', () => {
    sound.toggleMute();
    drawMute();
  });
  return [backButton, muteButton];
}

export function createMatchScreen({ container, match: savedMatch, sound, vibrate, random = Math.random, onChange, onWin, onLeave }) {
  const document = container.ownerDocument;
  const window = document.defaultView;
  const isStill = () => isMotionReduced(window);
  const pace = createPace();
  const cards = createPlayerCards(document, savedMatch.players);
  const table = createTable(document, { players: savedMatch.players, isStill });
  const announcement = element(document, 'p', { className: 'sr-only', 'aria-live': 'polite' });
  const area = element(document, 'div', { className: 'parques-table', 'data-board': table.board.name }, [
    element(document, 'h1', { className: 'sr-only', text: 'Parqués' }),
    table.boardNode, ...cards.nodes, ...createNavigation(document, { sound, onLeave }), ...table.overlays, announcement,
  ]);

  let match = savedMatch;
  let shownPlayers = match.players;
  let shownTurn = match.turn;
  // Why the player rolls again, for the words of the next roll.
  let extraReasons = [];
  let news = {
    ...(match.roll ? { dice: match.roll.dice, isOldThrow: false, diceKind: null } : describeDice(match)), headline: '', instruction: '', actions: [],
  };

  function show(changes) {
    news = { ...news, ...changes };
    area.dataset.activeSeat = cards.nodes[shownTurn].dataset.seat;
    cards.render(shownPlayers, shownTurn, news);
  }

  // The styles know which way each card is turned on each kind of screen.
  const getTurn = () => Number(window.getComputedStyle(cards.nodes[shownTurn]).getPropertyValue('--turn')) || 0;
  const turnChoice = createTurnChoice({ table, getTurn, ask: (instruction, actions) => show({ headline: '', instruction, actions }) });
  const playback = createTurnPlayback({
    table, pace, sound, vibrate, isStill,
    onShow(players, event) {
      shownPlayers = players;
      if (event.type === 'extra-roll') extraReasons = event.reasons;
      if (event.type === 'next-turn' || event.type === 'turn-skipped') {
        shownTurn = event.player;
        news = { ...news, dice: createBlankDice(match), isOldThrow: false, diceKind: null, headline: '' };
      }
      show({ instruction: EVENT_NEWS[event.type] ?? '' });
    },
  });

  async function playStep({ match: nextMatch, events }, beforeEvents) {
    const { players } = match;
    match = nextMatch;
    onChange(match);
    await beforeEvents?.();
    if (events.length) announcement.textContent = describeEvents(events, players).join(' ');
    await playback.play(events, players);
  }

  async function throwDice(dice) {
    show({ dice, isOldThrow: false, headline: '', instruction: '', actions: [] });
    sound.play('diceRoll');
    if (!isStill()) {
      cards.setRolling(true);
      for (let count = 0; count < DIE_FACE_COUNT; count += 1) {
        cards.showFaces(dice.map(() => 1 + Math.floor(Math.random() * DIE_FACES)));
        await pace.wait(DIE_FACE_MS);
      }
      cards.setRolling(false);
      cards.showFaces(dice);
    }
    announcement.textContent = describeThrow(match.players[shownTurn], dice);
    if (isDouble(dice)) {
      show({ headline: DOUBLE_HEADLINE });
      sound.play('double');
      vibrate(DOUBLE_BUZZ);
    }
    await pace.wait(isDouble(dice) ? DOUBLE_REST_MS : DICE_REST_MS);
  }

  const waitForThrow = () => new Promise((resolve) => { show({ actions: [{ label: 'Lanzar', onTap: resolve, isThrow: true }] }); });

  async function takeRoll() {
    show({ ...describeDice(match), ...describeRollPrompt(match, extraReasons), actions: [] });
    extraReasons = [];
    if (match.players[match.turn].isMachine) await pace.wait(MACHINE_ROLL_MS);
    else await waitForThrow();
    const dice = rollDice(match, random);
    await playStep(startRoll(match, dice), () => throwDice(dice));
  }

  async function chooseMove() {
    const automaticMove = findAutomaticMove(match);
    if (automaticMove) return automaticMove;
    if (!match.players[match.turn].isMachine) return turnChoice.choose(match);
    await pace.wait(MACHINE_MOVE_MS);
    return chooseMachineMove(match);
  }

  async function takeMove() {
    const move = await chooseMove();
    show({ instruction: '', actions: [] });
    await playStep(playMove(match, move));
  }

  async function run() {
    while (match.winner === null) await (match.roll ? takeMove() : takeRoll());
    onWin(match);
  }

  area.addEventListener('click', ({ target }) => {
    if (!target.closest('[data-nav]')) pace.skip();
  });
  container.replaceChildren(element(document, 'div', { className: 'parques-match' }, [area]));
  show({});
  run();

  return {
    destroy() {
      pace.stop();
      container.replaceChildren();
    },
  };
}
