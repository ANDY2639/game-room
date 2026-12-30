// What happens to the pawns when one of them moves. Nothing here changes what it is given.
import { getTrackPosition, isExit, isSafeSquare, JAIL } from './board.js';

export function updatePawn(players, playerIndex, pawnIndex, changes) {
  const player = players[playerIndex];
  const pawns = player.pawns.with(pawnIndex, { ...player.pawns[pawnIndex], ...changes });
  return players.with(playerIndex, { ...player, pawns });
}

export const sendToJail = (players, playerIndex, pawnIndex) => updatePawn(players, playerIndex, pawnIndex, { progress: JAIL, hasShield: false, freeze: null });

// Nobody is captured, whoever else is on the two squares.
export const swapPawns = (players, { player, pawn, to, rival }) => updatePawn(
  updatePawn(players, player, pawn, { progress: to }), rival.player, rival.pawn, { progress: rival.to },
);

// Every opponent on the square goes to jail; a shield saves its pawn and is lost.
export function captureOn(players, board, playerIndex, position) {
  const opponents = players.flatMap(({ color, pawns }, player) => (player === playerIndex ? [] : pawns
    .map(({ progress, hasShield }, pawn) => ({ player, pawn, hasShield, position: getTrackPosition(board, color, progress) }))
    .filter((opponent) => opponent.position === position)));
  let next = players;
  for (const { player, pawn, hasShield } of opponents) {
    next = hasShield ? updatePawn(next, player, pawn, { hasShield: false }) : sendToJail(next, player, pawn);
  }
  const identify = ({ player, pawn }) => ({ player, pawn });
  return {
    players: next,
    captured: opponents.filter(({ hasShield }) => !hasShield).map(identify),
    shielded: opponents.filter(({ hasShield }) => hasShield).map(identify),
  };
}

const canCaptureOn = (position) => position !== null && !isExit(position) && !isSafeSquare(position);

// Puts a pawn on a square and captures there, if that square allows it.
export function placePawn(players, board, playerIndex, pawnIndex, progress) {
  const moved = updatePawn(players, playerIndex, pawnIndex, { progress });
  const position = getTrackPosition(board, players[playerIndex].color, progress);
  return canCaptureOn(position) ? captureOn(moved, board, playerIndex, position) : { players: moved, captured: [], shielded: [] };
}

// Follows the moves of a play using only the dice, ignoring whatever is hidden on the board.
export function simulatePlay(players, board, playerIndex, play) {
  let current = players;
  return play.map(({ pawn, value }) => {
    const from = current[playerIndex].pawns[pawn].progress;
    const { players: next, captured } = placePawn(current, board, playerIndex, pawn, from + value);
    current = next;
    return { pawn, value, from, to: from + value, captured };
  });
}
