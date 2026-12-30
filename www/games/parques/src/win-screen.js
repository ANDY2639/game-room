import { element } from '../../../shared/dom.js';
import { drawIcon } from './icons.js';
import { MIN_PLAYERS } from './match.js';
import { LIGHT_COLORS, PLAYER_COLORS } from './palette.js';
import { drawPawnIcon } from './pawn-art.js';
import { createNamedRow } from './player-row.js';

const CONFETTI_CLASSES = ['bg-mango', 'bg-finger-blue', 'bg-finger-green', 'bg-finger-pink', 'bg-cream', 'bg-finger-purple'];
const CONFETTI_COUNT = 34;
// A longer name is written smaller, to fit in two lines.
const LONG_NAME_LENGTH = 9;
const GOLDEN_RATIO = 0.618;

// The golden ratio spreads the pieces evenly, the same way every time.
function createConfetti(document) {
  return Array.from({ length: CONFETTI_COUNT }, (_, index) => {
    const left = ((index * GOLDEN_RATIO) % 1) * 95 + 2;
    const top = ((index + 0.5) / CONFETTI_COUNT) * 97;
    return element(document, 'span', {
      className: `absolute h-[7px] w-3 ${CONFETTI_CLASSES[index % CONFETTI_CLASSES.length]}`,
      style: `left: ${left.toFixed(1)}%; top: ${top.toFixed(1)}%; rotate: ${(index * 47) % 180}deg`,
    });
  });
}

// The winner, and who stays for the rematch. The callbacks receive the indexes of the players who leave.
export function createWinScreen(document, { onRematch, onNewMatch }) {
  const screen = document.querySelector('[data-screen=win]');
  const find = (name) => screen.querySelector(`[data-${name}]`);
  const [title, pawns, hint, playerList] = ['win-title', 'win-pawns', 'win-hint', 'win-players'].map(find);
  let players;
  let leaving;

  find('confetti').append(...createConfetti(document));
  find('rematch').addEventListener('click', () => onRematch(leaving));
  find('new-match').addEventListener('click', () => onNewMatch(leaving));

  function createRemoveButton(name, index) {
    const button = element(document, 'button', { className: 'parques-remove', type: 'button', 'aria-label': `Quitar a ${name}` });
    button.innerHTML = drawIcon('remove');
    button.addEventListener('click', () => {
      leaving = [...leaving, index];
      renderPlayers();
    });
    return button;
  }

  function renderPlayers() {
    const canRemove = players.length - leaving.length > MIN_PLAYERS;
    hint.hidden = !canRemove;
    playerList.replaceChildren(...players.flatMap((player, index) => (
      leaving.includes(index) ? [] : [createNamedRow(document, player, canRemove ? [createRemoveButton(player.name, index)] : [])])));
  }

  function renderWinner({ name, color }, pawnCount) {
    title.textContent = `¡Ganó ${name}!`;
    title.toggleAttribute('data-long', name.length > LONG_NAME_LENGTH);
    title.style.backgroundColor = PLAYER_COLORS[color].fill;
    title.classList.toggle('text-ink', LIGHT_COLORS.includes(color));
    pawns.innerHTML = drawPawnIcon(color).repeat(pawnCount);
  }

  return {
    show(match) {
      ({ players } = match);
      leaving = [];
      renderWinner(players[match.winner], match.pawnCount);
      renderPlayers();
    },
  };
}
