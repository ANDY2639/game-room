// The buff that makes two pawns swap places.
import { getProgressAt, getTrackPosition, isWhiteSquare } from './board.js';

// The rival furthest ahead of the pawn, when both squares are on the route of both, or null.
export function findSwap(players, board, { player, pawn }) {
  const { color, pawns } = players[player];
  const { progress } = pawns[pawn];
  const position = getTrackPosition(board, color, progress);
  const swaps = players.flatMap((rival, rivalPlayer) => (rivalPlayer === player ? [] : rival.pawns.flatMap((rivalPawn, index) => {
    const rivalPosition = getTrackPosition(board, rival.color, rivalPawn.progress);
    if (rivalPosition === null || !isWhiteSquare(rivalPosition)) return [];
    const [to, rivalTo] = [getProgressAt(board, color, rivalPosition), getProgressAt(board, rival.color, position)];
    return to === null || rivalTo === null || to <= progress ? [] : [{ to, rival: { player: rivalPlayer, pawn: index, to: rivalTo } }];
  })));
  return swaps.reduce((furthest, swap) => (furthest && furthest.to >= swap.to ? furthest : swap), null);
}
