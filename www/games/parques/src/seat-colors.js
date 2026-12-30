// Which colour each player has, and the order of the turns that comes from it. The colours of the board never move:
// a player who takes another colour plays from another corner.
import { getBoard } from './board.js';

// Without anyone choosing, in the order of the turns.
const DEFAULT_COLORS = {
  2: ['red', 'yellow'],
  3: ['red', 'yellow', 'blue'],
  4: ['red', 'green', 'yellow', 'blue'],
  5: ['red', 'blue', 'orange', 'purple', 'yellow'],
  6: ['red', 'green', 'blue', 'orange', 'purple', 'yellow'],
};

export const getDefaultColors = (playerCount) => DEFAULT_COLORS[playerCount];

function findOppositeColor({ armColors }, color) {
  return armColors[(armColors.indexOf(color) + armColors.length / 2) % armColors.length];
}

// The seats in play, each with a colour of its own that is on the board. Whoever has one that fits keeps it.
export function assignColors(seats, playerCount) {
  const board = getBoard(playerCount);
  const wanted = seats.slice(0, playerCount).map(({ color }) => color);
  const kept = wanted.map((color, index) => (board.armColors.includes(color) && wanted.indexOf(color) === index ? color : null));
  const facing = playerCount === 2 && kept[0] ? [findOppositeColor(board, kept[0])] : [];
  const free = [...new Set([...facing, ...getDefaultColors(playerCount), ...board.armColors])].filter((color) => !kept.includes(color));
  const colors = kept.map((color) => color ?? free.shift());
  return seats.map((seat, index) => (index < playerCount ? { ...seat, color: colors[index] } : seat));
}

// Whoever had the colour gets the one that is left.
export function pickColor(seats, index, color) {
  const previous = seats[index].color;
  return seats.map((seat, position) => {
    if (position === index) return { ...seat, color };
    return seat.color === color ? { ...seat, color: previous } : seat;
  });
}

// The indexes of the players in the order of their turns: around the board, the way the pawns move, from the first one.
export function listTurnOrder(players) {
  const { armColors } = getBoard(players.length);
  const [start, ...others] = players.map(({ color }) => armColors.indexOf(color));
  const distances = [0, ...others.map((arm) => (arm - start + armColors.length) % armColors.length)];
  return [...distances.keys()].sort((a, b) => distances[a] - distances[b]);
}

export const sortByTurn = (players) => listTurnOrder(players).map((index) => players[index]);
