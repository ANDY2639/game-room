import { createPlayerRow } from './player-row.js';
import { standings } from './rules.js';
import { describeNextTurn, describePlace } from './wording.js';

// Asks what to do with a match left halfway. Nothing of the match runs until the players choose.
export function createPendingScreen(document, { onResume, onStartNew }) {
  const [list, nextTurn, resumeButton, startNewButton] = ['pendingList', 'pendingTurn', 'resume', 'startNew']
    .map((id) => document.getElementById(id));

  resumeButton.addEventListener('click', onResume);
  startNewButton.addEventListener('click', onStartNew);

  return {
    show({ players, turn }) {
      list.replaceChildren(...standings(players).map((index) => createPlayerRow(document, players[index], {
        place: describePlace(players[index].pos),
        isActive: index === turn,
      })));
      nextTurn.textContent = describeNextTurn(players[turn].name);
      resumeButton.focus();
    },
  };
}
