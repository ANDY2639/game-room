// The cards around the board. The one of the player whose turn it is grows, with the dice and what to do.
import { element } from '../../../shared/dom.js';
import { drawDie } from './die-art.js';
import { drawEffectIcon } from './effect-icons.js';
import { LIGHT_COLORS, PLAYER_COLORS } from './palette.js';
import { findSeat } from './seats.js';
import { describeStanding, listStates } from './turn-words.js';

// The answers of a question explain themselves.
const isQuestion = ({ actions }) => actions.some(({ detail }) => detail);

// With more lines, a card writes them smaller.
const ROOMY_LINE_COUNT = 2;

export function createPlayerCards(document, players) {
  const cards = players.map(({ color }) => element(document, 'section', {
    className: 'parques-card', 'data-seat': findSeat(players.length, color), style: `--player: ${PLAYER_COLORS[color].fill}`,
  }));
  let dice = [];
  let diceKind = null;
  let isUsingKeyboard = false;

  const createLine = (text) => element(document, 'p', { className: 'parques-card-line', text });

  // One line for all: with several, only the drawings are seen.
  function createStatesLine(states) {
    const words = states.flatMap(({ type, text }) => {
      const word = element(document, 'span', { className: states.length > 1 ? 'sr-only' : '', text });
      const icon = element(document, 'span', { className: 'parques-card-icon' });
      icon.innerHTML = drawEffectIcon(type);
      return [icon, word, ' '];
    });
    return element(document, 'p', { className: 'parques-card-line' }, words);
  }

  function createStanding(player) {
    const states = listStates(player);
    return [...describeStanding(player, players.length).map(createLine), ...(states.length ? [createStatesLine(states)] : [])];
  }

  function createAction({ label, detail, onTap }) {
    const button = element(document, 'button', { className: detail ? 'parques-answer' : 'parques-action', type: 'button' }, detail
      ? [element(document, 'span', { className: 'parques-answer-number', text: label }), ' ', element(document, 'span', { text: detail })]
      : [label]);
    button.addEventListener('click', ({ detail: clickCount }) => {
      isUsingKeyboard = clickCount === 0;
      onTap();
    });
    return button;
  }

  function showFaces(values) {
    dice.forEach((die, index) => {
      const value = values[index];
      die.innerHTML = drawDie(value, diceKind);
      die.setAttribute('aria-label', value ? `Dado: ${value}` : 'Dado sin lanzar');
    });
  }

  // Touching the dice does what the button to throw them does, which is the one for the keyboard and for screen readers.
  function createDice({ dice: values, diceKind: kind, isOldThrow, actions }) {
    const throwAction = actions.find(({ isThrow }) => isThrow);
    diceKind = kind;
    dice = values.map(() => element(document, 'span', { className: 'parques-die', role: 'img', 'data-die': '', ...(kind && { 'data-kind': kind }) }));
    showFaces(values);
    const tray = element(document, 'div', { className: 'parques-dice' }, dice);
    tray.toggleAttribute('data-old', isOldThrow);
    tray.toggleAttribute('data-ready', Boolean(throwAction));
    if (throwAction) tray.addEventListener('click', throwAction.onTap);
    return tray;
  }

  function createTurnContent(news) {
    const { headline, instruction, actions } = news;
    const words = [
      ...(headline ? [element(document, 'strong', { className: 'parques-headline', text: headline }), ' '] : []),
      ...(instruction ? [element(document, 'span', { text: instruction })] : []),
    ];
    return [
      createDice(news),
      element(document, 'p', { className: 'parques-instruction' }, words),
      element(document, 'div', { className: 'parques-actions', 'data-count': actions.length }, actions.map(createAction)),
    ];
  }

  return {
    nodes: cards,
    render(shownPlayers, turn, news) {
      shownPlayers.forEach((player, index) => {
        const card = cards[index];
        const isActive = index === turn;
        const content = isActive ? createTurnContent(news) : createStanding(player);
        card.replaceChildren(element(document, 'h2', { className: 'parques-card-name', text: player.name }), ' ', ...content.flatMap((node) => [node, ' ']));
        card.toggleAttribute('data-active', isActive);
        card.toggleAttribute('data-crowded', !isActive && content.length > ROOMY_LINE_COUNT);
        card.toggleAttribute('data-asking', isActive && isQuestion(news));
        card.classList.toggle('text-ink', isActive && LIGHT_COLORS.includes(player.color));
        if (isActive) card.setAttribute('aria-current', 'true');
        else card.removeAttribute('aria-current');
      });
      // The button that had the focus is gone.
      if (isUsingKeyboard) cards[turn].querySelector('button')?.focus();
    },
    showFaces,
    setRolling: (isRolling) => dice.forEach((die) => die.toggleAttribute('data-rolling', isRolling)),
  };
}
