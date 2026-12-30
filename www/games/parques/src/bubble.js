// The bubble beside the pawn that has been touched, with a button for each number it can play.
import { element } from '../../../shared/dom.js';
import { placeBubble } from './bubble-place.js';
import { moveTo } from './markup.js';

const isSideways = (turn) => turn % 180 !== 0;

function findTail({ side, x, y, tail }, size) {
  if (side === 'left') return { x: x + size.width / 2, y: y + tail };
  if (side === 'right') return { x: x - size.width / 2, y: y + tail };
  return { x: x + tail, y: side === 'top' ? y + size.height / 2 : y - size.height / 2 };
}

// table is the board: its size in units, and how many pixels a unit takes. turn is how much the player's side is turned.
export function createBubble(document, { pawn, others, values, table, turn, onChoose }) {
  const buttons = values.map((value) => {
    const button = element(document, 'button', { className: 'parques-bubble-number', type: 'button', text: `${value}`, 'aria-label': `Mover ${value}` });
    button.addEventListener('click', () => onChoose(value));
    return button;
  });
  const numbers = element(document, 'div', { className: 'parques-bubble' }, buttons);
  const tail = element(document, 'span', { className: 'parques-bubble-tail' });
  const node = element(document, 'div', { 'data-bubble': '' }, [numbers, tail]);

  return {
    node,
    // Its size is only known once it is on the page.
    place() {
      const [length, depth] = [numbers.offsetWidth, numbers.offsetHeight].map((pixels) => pixels / table.pixelsPerUnit);
      const size = isSideways(turn) ? { width: depth, height: length } : { width: length, height: depth };
      const spot = placeBubble({ pawn, size, table, others });
      numbers.style.transform = `${moveTo(spot)} rotate(${turn}deg)`;
      tail.style.transform = moveTo(findTail(spot, size));
      tail.dataset.side = spot.side;
    },
  };
}
