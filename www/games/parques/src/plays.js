// Every way the rules let a roll be played. A play is a list of moves, { pawn, value }.
import { isOnBoard } from './board.js';

// What a double 1 can be worth besides 2, moved by a single pawn.
export const LEAP_VALUE = 21;

const createMoveCheck = (board, pawns) => (pawn, value) => pawns[pawn].freeze !== 'this-turn'
  && isOnBoard(board, pawns[pawn].progress) && pawns[pawn].progress + value <= board.starProgress;

export function listPlays(board, pawns, dice) {
  const canMove = createMoveCheck(board, pawns);
  const indexes = pawns.map((_, pawn) => pawn);
  const listSingles = (value) => indexes.filter((pawn) => canMove(pawn, value)).map((pawn) => [{ pawn, value }]);
  if (dice.length === 1) return listSingles(dice[0]);

  const [first, second] = dice;
  const isDoubleOne = first === 1 && second === 1;
  const totals = [...listSingles(first + second), ...(isDoubleOne ? listSingles(LEAP_VALUE) : [])];
  const orders = first === second ? [[first, second]] : [[first, second], [second, first]];
  const splitsAndLoneDice = orders.flatMap(([value, otherValue]) => indexes.filter((pawn) => canMove(pawn, value)).flatMap((pawn) => {
    const partners = indexes.filter((other) => other !== pawn && canMove(other, otherValue));
    if (partners.length) return partners.map((other) => [{ pawn, value }, { pawn: other, value: otherValue }]);
    // One die alone, only when nobody can use the other one and this pawn cannot take both.
    return canMove(pawn, first + second) ? [] : [[{ pawn, value }]];
  }));
  // With a double both orders name the same lone die.
  const unique = new Map([...totals, ...splitsAndLoneDice].map((play) => [JSON.stringify(play), play]));
  return [...unique.values()];
}

// The half of a double left after bringing out a single pawn: another pawn moves it, if there is one in play.
export function listHalfPlays(board, pawns, value, newcomer) {
  const canMove = createMoveCheck(board, pawns);
  const isAlone = pawns.every(({ progress }, pawn) => pawn === newcomer || !isOnBoard(board, progress));
  return pawns.map((_, pawn) => pawn)
    .filter((pawn) => (isAlone || pawn !== newcomer) && canMove(pawn, value))
    .map((pawn) => [{ pawn, value }]);
}

const isSameMove = (move, other) => move.pawn === other.pawn && move.value === other.value;

// The plays still open after the moves already made.
export const listOpenPlays = (plays, made) => plays.filter((play) => (
  play.length > made.length && made.every((move, index) => isSameMove(move, play[index]))
));

export function listNextMoves(plays, made) {
  const moves = listOpenPlays(plays, made).map((play) => play[made.length]);
  return moves.filter((move, index) => moves.findIndex((other) => isSameMove(move, other)) === index);
}
