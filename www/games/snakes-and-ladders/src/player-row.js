import { element } from '../../../shared/dom.js';
import { pawnIcon } from './pawn-art.js';

// A player in a list: their pawn, with its bubble if they wear one, their name and where they are.
export function createPlayerRow(document, player, { place, isActive }) {
  const row = element(document, 'li');
  row.classList.toggle('on', isActive);
  row.classList.toggle('shielded', Boolean(player.shield));
  row.innerHTML = pawnIcon(player);
  row.append(element(document, 'span', { text: player.name }), element(document, 'b', { text: place }));
  return row;
}
