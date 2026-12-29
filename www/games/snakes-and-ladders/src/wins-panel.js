import { element } from '../../../shared/dom.js';
import { confirmTap } from './confirm-tap.js';
import { ranking } from './history.js';

const formatDay = (date) => new Date(date).toLocaleDateString('es', { day: 'numeric', month: 'long' });

// Who has won the most matches on this device.
export function createWinsPanel(document, { onClear }) {
  const [section, list, noWins, lastWin, clearButton] = ['wins', 'ranking', 'noWins', 'lastWin', 'clear'].map((id) => document.getElementById(id));

  const createRow = ({ name, wins, played }, index) => element(document, 'li', {}, [
    element(document, 'b', { text: String(index + 1) }),
    element(document, 'span', { text: name }),
    element(document, 'div', {}, [
      element(document, 'b', { text: String(wins) }),
      element(document, 'small', { text: `de ${played}` }),
    ]),
  ]);

  confirmTap(clearButton, { question: '¿Borrar todo? Toca otra vez', isNeeded: () => true, onConfirm: onClear });

  return {
    placeIn: (container) => container.append(section),
    update(wins) {
      const last = wins.at(-1);
      list.replaceChildren(...ranking(wins).map(createRow));
      noWins.hidden = Boolean(last);
      lastWin.hidden = !last;
      clearButton.hidden = !last;
      if (last) lastWin.textContent = `Victorias de partidas jugadas. La última la ganó ${last.winner} el ${formatDay(last.date)}.`;
    },
  };
}
