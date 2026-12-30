import { element } from '../../../shared/dom.js';
import { getBoard } from './board.js';
import { createNamedRow } from './player-row.js';

function describeProgress({ pawns }, { starProgress }) {
  const arrivedCount = pawns.filter(({ progress }) => progress === starProgress).length;
  return `${arrivedCount} de ${pawns.length} en la estrella`;
}

// Asks what to do with a match left halfway. Nothing of the match runs until the players choose.
export function createPendingScreen(document, { onResume, onStartNew }) {
  const screen = document.querySelector('[data-screen=pending]');
  const find = (name) => screen.querySelector(`[data-${name}]`);
  const [playerList, nextTurn, resumeButton] = ['pending-players', 'pending-turn', 'resume'].map(find);

  resumeButton.addEventListener('click', onResume);
  find('start-new').addEventListener('click', onStartNew);

  return {
    show({ players, turn }) {
      const board = getBoard(players.length);
      playerList.replaceChildren(...players.map((player, index) => {
        const progress = element(document, 'span', { className: 'flex-none pr-3 text-base', text: describeProgress(player, board), 'data-progress': '' });
        const row = createNamedRow(document, player, [progress]);
        row.toggleAttribute('data-active', index === turn);
        return row;
      }));
      nextTurn.textContent = `Le toca a ${players[turn].name}`;
    },
  };
}
