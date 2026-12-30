import { element } from '../../../shared/dom.js';
import { PLAYER_COLORS } from './palette.js';
import { drawPawnIcon } from './pawn-art.js';

// The row of a player: their colour and whatever the screen puts beside it.
export function createPlayerRow(document, contents) {
  return element(document, 'li', { className: 'parques-row' }, [element(document, 'span', { className: 'parques-swatch' }), ...contents]);
}

export function paintPlayerRow(row, color) {
  const swatch = row.firstElementChild;
  swatch.style.backgroundColor = PLAYER_COLORS[color].fill;
  swatch.innerHTML = drawPawnIcon(color);
}

// A row that only tells who the player is, with an optional element at the end.
export function createNamedRow(document, { name, color }, ending = []) {
  const label = element(document, 'span', { className: 'min-w-0 flex-1 truncate', text: name, 'data-name': '' });
  const row = createPlayerRow(document, [label, ...ending]);
  paintPlayerRow(row, color);
  return row;
}
