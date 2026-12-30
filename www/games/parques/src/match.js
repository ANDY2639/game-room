// A match as plain data: how it starts, its dice and its rematch.
import { getBoard, JAIL } from './board.js';
import { hideEffects } from './effects.js';
import { assignColors, sortByTurn } from './seat-colors.js';

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 6;
export const PAWN_COUNTS = [2, 3, 4];
export const DIE_FACES = 6;
// To leave jail with every pawn there.
export const JAIL_TRIES = 3;

function hasOwnColors(players) {
  const { armColors } = getBoard(players.length);
  const colors = new Set(players.map(({ color }) => color));
  return colors.size === players.length && players.every(({ color }) => armColors.includes(color));
}

function validatePlayerCount({ length }) {
  if (length < MIN_PLAYERS || length > MAX_PLAYERS) throw new RangeError(`The game is for ${MIN_PLAYERS} to ${MAX_PLAYERS} players`);
}

export function createMatch({ players, pawnCount, hasSoplo, hasEffects, disabledEffects }, random) {
  validatePlayerCount(players);
  if (!PAWN_COUNTS.includes(pawnCount)) throw new RangeError(`Each colour plays with ${PAWN_COUNTS.join(', ')} pawns`);
  if (!hasOwnColors(players)) throw new RangeError('Every player needs a colour of their own that is on the board');
  return {
    players: players.map(({ color, name, isMachine }) => ({
      color, name, isMachine, isAsleep: false, nextDice: null,
      pawns: Array.from({ length: pawnCount }, () => ({ progress: JAIL, hasShield: false, freeze: null })),
    })),
    pawnCount, hasSoplo, hasEffects, disabledEffects,
    effects: hasEffects ? hideEffects(getBoard(players.length), disabledEffects, random) : {},
    turn: 0, jailTries: 0, roll: null, lastDice: null, winner: null,
  };
}

// The last pawn, one square short of the star, is played with a single die.
export function countDice({ players, turn }) {
  const { starProgress } = getBoard(players.length);
  const unfinished = players[turn].pawns.filter(({ progress }) => progress !== starProgress);
  return unfinished.length === 1 && unfinished[0].progress === starProgress - 1 ? 1 : 2;
}

const rollBetween = (lowest, highest, random) => lowest + Math.floor(random() * (highest - lowest + 1));

function rollBadDice(random) {
  const first = rollBetween(1, 3, random);
  const second = rollBetween(1, 2, random);
  // Never a double.
  return [first, second < first ? second : second + 1];
}

const SPECIAL_ROLLS = {
  golden: (random) => [rollBetween(4, 6, random), rollBetween(4, 6, random)],
  bad: rollBadDice,
};

// Golden and bad dice are always two: they wait while the player rolls a single one.
export const findSpecialDice = (match) => (countDice(match) === 2 ? match.players[match.turn].nextDice ?? null : null);

export function rollDice(match, random) {
  const specialDice = findSpecialDice(match);
  if (specialDice) return SPECIAL_ROLLS[specialDice](random);
  return Array.from({ length: countDice(match) }, () => rollBetween(1, DIE_FACES, random));
}

export const isDie = (value) => Number.isInteger(value) && value >= 1 && value <= DIE_FACES;

// leaving holds the indexes of the players who do not stay.
export function createRematch(match, leaving, random) {
  const staying = match.players.filter((_, index) => !leaving.includes(index));
  validatePlayerCount(staying);
  return createMatch({ ...match, players: sortByTurn(assignColors(staying, staying.length)) }, random);
}
