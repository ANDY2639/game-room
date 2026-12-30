import { element } from '../../../shared/dom.js';
import { dieSvg } from './die-art.js';
import { createPlayerRow } from './player-row.js';
import { canLeave, playersForRematch } from './roster.js';
import { colorOf, standings } from './rules.js';
import { describePlace } from './wording.js';

// The panel beside the board: whose turn it is, the die and where everyone is.
export function createPlayPanel(document, { settings, onRoll, onRematch, onToggleLeaving }) {
  const [panel, turnLabel, name, rollButton, die, log, list, rematchButton] = ['play', 'turnLabel', 'who', 'roll', 'die', 'log', 'list', 'again']
    .map((id) => document.getElementById(id));
  let shownFace = 5;

  rollButton.addEventListener('click', onRoll);
  rematchButton.addEventListener('click', onRematch);
  list.addEventListener('click', ({ target }) => {
    if (target.classList.contains('leave')) onToggleLeaving(Number(target.closest('li').dataset.player));
  });

  // Once the match is over, the X takes someone out of the rematch and the arrow brings them back.
  const createLeaveButton = ({ name: playerName, leaving }) => element(document, 'button', {
    type: 'button',
    className: 'leave',
    text: leaving ? '↺' : '✕',
    'aria-label': leaving ? `Devolver a ${playerName} a la revancha` : `Sacar a ${playerName} de la revancha`,
  });

  function createRow(index, { players, activeIndex, isOver }) {
    const player = players[index];
    const row = createPlayerRow(document, player, {
      place: describePlace(player.pos),
      isActive: index === activeIndex,
    });
    row.dataset.player = index;
    row.classList.toggle('leaving-player', Boolean(isOver && player.leaving));
    if (isOver && (player.leaving || canLeave(players))) row.append(createLeaveButton(player));
    return row;
  }

  function slideFromOldPlace(row, oldTop = row.offsetTop) {
    const shift = oldTop - row.offsetTop;
    if (!shift || !settings.effects) return;
    row.animate([{ transform: `translateY(${shift}px)` }, { transform: 'none' }], { duration: 450, easing: 'ease-out' });
  }

  function updateList(state) {
    const oldTops = new Map([...list.children].map((row) => [row.dataset.player, row.offsetTop]));
    list.replaceChildren(...standings(state.players).map((index) => createRow(index, state)));
    for (const row of list.children) slideFromOldPlace(row, oldTops.get(row.dataset.player));
  }

  function drawDie(face, color) {
    shownFace = face;
    die.innerHTML = dieSvg(face, color);
  }

  function describeState({ players, activeIndex, isOver, secondsLeft }) {
    if (secondsLeft > 0) return ['Memoricen el tablero', secondsLeft];
    return [isOver ? '¡Ganó!' : 'Turno de', players[activeIndex].name];
  }

  return {
    drawDie,
    spinDie() {
      die.classList.remove('spin');
      // Reading the layout makes the browser start the animation again.
      die.getBoundingClientRect();
      die.classList.add('spin');
    },
    announce(text) {
      log.textContent = text;
    },
    scrollToTop() {
      panel.scrollTop = 0;
    },
    // activeIndex: whose turn it is or, once the match is over, who won.
    update(state) {
      const { players, activeIndex, isOver, isBusy, secondsLeft } = state;
      const active = players[activeIndex];
      const isMemorizing = secondsLeft > 0;
      [turnLabel.textContent, name.textContent] = describeState(state);
      drawDie(shownFace, colorOf(active));
      updateList(state);
      rollButton.hidden = isOver;
      rollButton.style.visibility = isMemorizing ? 'hidden' : '';
      rollButton.disabled = isBusy || active.cpu;
      rematchButton.hidden = !isOver;
      rematchButton.textContent = `Revancha con ${playersForRematch(players).length} jugadores`;
    },
  };
}
