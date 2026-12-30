import { createPlayerRow } from './player-row.js';
import { standings } from './rules.js';
import { describeNextTurn, describePlace } from './wording.js';

// Asks what to do with a match left halfway. Nothing of the match runs until the players choose.
export function createPendingScreen(document, { onResume, onStartNew }) {
  const [screen, list, nextTurn, resumeButton, startNewButton] = ['pending', 'pendingList', 'pendingTurn', 'resume', 'startNew']
    .map((id) => document.getElementById(id));

  function handleChoice(onChoose) {
    screen.hidden = true;
    onChoose();
  }

  resumeButton.addEventListener('click', () => handleChoice(onResume));
  startNewButton.addEventListener('click', () => handleChoice(onStartNew));

  return {
    show({ players, turn }) {
      list.replaceChildren(...standings(players).map((index) => createPlayerRow(document, players[index], {
        place: describePlace(players[index].pos),
        isActive: index === turn,
      })));
      nextTurn.textContent = describeNextTurn(players[turn].name);
      screen.hidden = false;
      resumeButton.focus();
    },
  };
}
