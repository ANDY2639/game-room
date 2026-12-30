import { element } from '../../../shared/dom.js';
import { getBoard } from './board.js';
import { PLAYER_COLORS } from './palette.js';
import { COLOR_NAMES } from './wording.js';

const capitalize = (word) => word[0].toUpperCase() + word.slice(1);

// The colours of the board in use, over the setup screen. A touch outside or Escape closes them without choosing.
export function createColorPicker(document, { pageBehind }) {
  const picker = document.querySelector('[data-color-picker]');
  const [title, swatches] = ['picker-title', 'swatches'].map((name) => picker.querySelector(`[data-${name}]`));
  let close = () => {};

  // players are in the order of their turns, and turn is the one who chooses.
  function createSwatch(color, players, turn, onChoose) {
    const owner = players.findIndex((player) => player.color === color);
    const isTaken = owner >= 0 && owner !== turn;
    const name = capitalize(COLOR_NAMES[color]);
    const button = element(document, 'button', {
      className: 'parques-color', type: 'button', style: `--player: ${PLAYER_COLORS[color].fill}`,
      'aria-pressed': String(owner === turn), 'aria-label': isTaken ? `${name}, lo tiene el jugador ${owner + 1}` : name,
    }, [element(document, 'span', { className: 'parques-turn', text: owner >= 0 ? String(owner + 1) : '' })]);
    button.addEventListener('click', () => {
      onChoose(color);
      close();
    });
    return button;
  }

  picker.addEventListener('click', ({ target }) => {
    if (target === picker) close();
  });
  document.addEventListener('keydown', ({ key }) => {
    if (key === 'Escape' && !picker.hidden) close();
  });

  return {
    open(players, turn, { onChoose, onClose }) {
      title.textContent = `Color del jugador ${turn + 1}`;
      swatches.replaceChildren(...getBoard(players.length).armColors.map((color) => createSwatch(color, players, turn, onChoose)));
      const toggle = (isOpen) => {
        picker.hidden = !isOpen;
        pageBehind.inert = isOpen;
      };
      close = () => {
        toggle(false);
        onClose();
      };
      toggle(true);
      swatches.querySelector('[aria-pressed=true]').focus();
    },
  };
}
