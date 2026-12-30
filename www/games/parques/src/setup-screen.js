import { element } from '../../../shared/dom.js';
import { drawBoardPreview } from './board-art.js';
import { getBoard } from './board.js';
import { createChoice } from './choice.js';
import { createColorPicker } from './color-picker.js';
import { drawIcon } from './icons.js';
import { MAX_PLAYERS, MIN_PLAYERS, PAWN_COUNTS } from './match.js';
import { isMotionReduced } from './motion.js';
import { PLAYER_COLORS } from './palette.js';
import { assignColors, listTurnOrder, pickColor } from './seat-colors.js';
import { BOARD_NAMES, COLOR_NAMES, describeTurn } from './wording.js';

const PLAYER_COUNTS = Array.from({ length: MAX_PLAYERS - MIN_PLAYERS + 1 }, (_, index) => MIN_PLAYERS + index);
const MAX_NAME_LENGTH = 14;
const ROW_MOVE = { duration: 450, easing: 'cubic-bezier(0.3, 1.2, 0.5, 1)' };

const labelNumbers = (numbers) => numbers.map((number) => [number, number]);

// The row of a player. Its number is the one of their turn, and its colour can be touched to take another one.
function createSeatRow(document, { onRename, onSwitchKind, onOpenColors }) {
  const turnNumber = element(document, 'span', { className: 'parques-turn' });
  const colorButton = element(document, 'button', { className: 'parques-color', type: 'button', 'aria-haspopup': 'dialog' }, [turnNumber]);
  const nameField = element(document, 'input', { className: 'parques-name', type: 'text', maxlength: MAX_NAME_LENGTH, autocomplete: 'off' });
  const kindButton = element(document, 'button', { className: 'parques-kind', type: 'button' });
  colorButton.addEventListener('click', onOpenColors);
  nameField.addEventListener('input', () => onRename(nameField.value));
  kindButton.addEventListener('click', onSwitchKind);

  return {
    row: element(document, 'li', { className: 'parques-row' }, [colorButton, nameField, kindButton]),
    focusColor: () => colorButton.focus(),
    render({ name, isMachine, color }, turn) {
      const kind = isMachine ? 'Máquina' : 'Persona';
      turnNumber.textContent = turn + 1;
      colorButton.style.setProperty('--player', PLAYER_COLORS[color].fill);
      colorButton.setAttribute('aria-label', `Color del jugador ${turn + 1}: ${COLOR_NAMES[color]}. Toca para cambiarlo`);
      nameField.value = name;
      nameField.placeholder = describeTurn(turn);
      nameField.setAttribute('aria-label', `Nombre del jugador ${turn + 1}`);
      kindButton.innerHTML = drawIcon(isMachine ? 'machine' : 'person') + kind;
      kindButton.toggleAttribute('data-machine', isMachine);
      kindButton.setAttribute('aria-label', `${name.trim() || describeTurn(turn)}: juega una ${kind.toLowerCase()}. Toca para cambiar`);
    },
  };
}

// Puts the rows in order. The ones already in sight slide to their new place, so that everyone sees who went where.
function sortRows(list, rows) {
  const window = list.ownerDocument.defaultView;
  const topsBefore = new Map([...list.children].filter(({ hidden }) => !hidden).map((row) => [row, row.offsetTop]));
  list.replaceChildren(...rows);
  for (const row of rows) {
    const distance = (topsBefore.get(row) ?? row.offsetTop) - row.offsetTop;
    if (distance && !isMotionReduced(window)) {
      row.animate([{ transform: `translateY(${distance}px)` }, { transform: 'none' }], ROW_MOVE);
    }
  }
}

// Who plays and with how many pawns. onChange receives the settings that change.
export function createSetupScreen(document, { onChange, onStart }) {
  const screen = document.querySelector('[data-screen=setup]');
  const find = (name) => screen.querySelector(`[data-${name}]`);
  const [seatList, preview, boardName] = ['seats', 'preview', 'board-name'].map(find);
  const colorPicker = createColorPicker(document, { pageBehind: screen });
  let shown = {};

  const changeSeat = (index, changes) => onChange({ seats: shown.seats.with(index, { ...shown.seats[index], ...changes }) });

  function openColors(index) {
    const { seats, turnOrder } = shown;
    colorPicker.open(turnOrder.map((seat) => seats[seat]), turnOrder.indexOf(index), {
      onChoose: (color) => onChange({ seats: [...pickColor(seats.slice(0, turnOrder.length), index, color), ...seats.slice(turnOrder.length)] }),
      onClose: seatRows[index].focusColor,
    });
  }

  // The colours in sight go with the number of players, to be kept.
  const playerCountChoice = createChoice(find('player-count'), {
    options: labelNumbers(PLAYER_COUNTS), onChoose: (playerCount) => onChange({ playerCount, seats: assignColors(shown.seats, playerCount) }),
  });
  const pawnCountChoice = createChoice(find('pawn-count'), { options: labelNumbers(PAWN_COUNTS), onChoose: (pawnCount) => onChange({ pawnCount }) });
  // One for each seat, whatever its place in the list.
  const seatRows = Array.from({ length: MAX_PLAYERS }, (_, index) => createSeatRow(document, {
    onRename: (name) => changeSeat(index, { name }),
    onSwitchKind: () => changeSeat(index, { isMachine: !shown.seats[index].isMachine }),
    onOpenColors: () => openColors(index),
  }));
  find('start').addEventListener('click', onStart);

  function drawTable({ playerCount, pawnCount }, colors, turnOrder) {
    const waiting = [...seatRows.keys()].slice(playerCount);
    for (const [index, { row }] of seatRows.entries()) row.hidden = index >= playerCount;
    const { name } = getBoard(playerCount);
    // With the board for six the rows are lower, so that all of them fit.
    seatList.toggleAttribute('data-crowded', name === 'six');
    sortRows(seatList, [...turnOrder, ...waiting].map((index) => seatRows[index].row));
    preview.innerHTML = drawBoardPreview(colors, pawnCount);
    boardName.textContent = BOARD_NAMES[name];
  }

  return {
    render(settings) {
      const { playerCount, pawnCount } = settings;
      const seats = assignColors(settings.seats, playerCount);
      const playing = seats.slice(0, playerCount);
      const turnOrder = listTurnOrder(playing);
      const colors = turnOrder.map((index) => seats[index].color);
      // The board is slow to draw, so writing a name leaves it alone, and the field being written stays where it is.
      const tableKey = [pawnCount, ...playing.map(({ color }) => color)].join(' ');
      const isSameTable = tableKey === shown.tableKey;
      shown = { seats, turnOrder, tableKey };
      playerCountChoice.select(playerCount);
      pawnCountChoice.select(pawnCount);
      turnOrder.forEach((index, turn) => seatRows[index].render(seats[index], turn));
      if (!isSameTable) drawTable(settings, colors, turnOrder);
    },
  };
}
