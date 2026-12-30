// The machine's choice. It only looks at what everyone can see: never at what is hidden.
import { getBoard, getExitColor, getTrackPosition, isExit, isSafeSquare, JAIL } from './board.js';
import { simulatePlay } from './pawns.js';
import { listOpenPlays } from './plays.js';

// Nobody can capture there: the lane, a safe square, or an exit whose owner has no pawn to bring out.
function isWithoutDanger(players, board, playerIndex, progress) {
  if (progress > board.lastTrackProgress) return true;
  const position = getTrackPosition(board, players[playerIndex].color, progress);
  if (isSafeSquare(position)) return true;
  if (!isExit(position)) return false;
  const exitColor = getExitColor(board, position);
  return !players.some(({ color, pawns }, index) => (
    index !== playerIndex && color === exitColor && pawns.some((pawn) => pawn.progress === JAIL)
  ));
}

// In the order of what the machine wants most.
function scorePlay(players, board, playerIndex, play) {
  const moves = simulatePlay(players, board, playerIndex, play);
  const count = (matches) => moves.filter(matches).length;
  const leader = moves.toSorted((a, b) => b.from - a.from)[0];
  return [
    count(({ captured }) => captured.length),
    count(({ to }) => to === board.starProgress),
    count(({ from, to }) => from <= board.lastTrackProgress && to < board.starProgress && isWithoutDanger(players, board, playerIndex, to)),
    leader.from,
    leader.value,
  ];
}

function compareScores(score, other) {
  const index = score.findIndex((value, position) => value !== other[position]);
  return index === -1 ? 0 : other[index] - score[index];
}

export function chooseMachineMove({ players, turn, roll }) {
  const board = getBoard(players.length);
  // Judged from where the roll started, the same way the soplo is.
  const [best] = listOpenPlays(roll.plays, roll.made)
    .map((play) => ({ play, score: scorePlay(roll.start, board, turn, play) }))
    .toSorted((a, b) => compareScores(a.score, b.score));
  return best.play[roll.made.length];
}
