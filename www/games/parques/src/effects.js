// The buffs and debuffs hidden on the board at the start of a match.
import { isWhiteSquare, listPositions } from './board.js';

export const BUFFS = ['shield', 'booster', 'extra-roll', 'golden-dice', 'swap', 'rocket'];
export const DEBUFFS = ['mine', 'sleep', 'freeze', 'bad-dice', 'exit', 'jail'];
export const EFFECT_TYPES = [...BUFFS, ...DEBUFFS];
export const SPECIAL_EFFECTS = ['rocket', 'exit', 'jail'];
// The ones that move the pawn some squares, and which way.
export const MOVE_DIRECTIONS = { booster: 1, mine: -1 };

const MIN_DISTANCE = 2;
const MAX_DISTANCE = 6;

// There is one of each. The board for six has room for one more of these.
const TWICE = { four: [], six: ['shield', 'booster', 'extra-roll', 'mine', 'sleep'] };

const rollDistance = (random) => MIN_DISTANCE + Math.floor(random() * (MAX_DISTANCE - MIN_DISTANCE + 1));

function findTarget(position, { type, distance }, { trackLength }) {
  return (position + MOVE_DIRECTIONS[type] * distance + trackLength) % trackLength;
}

// One per white square, and a mine or a booster never leads to another one.
function hideEffect(effects, type, board, random) {
  const effect = type in MOVE_DIRECTIONS ? { type, distance: rollDistance(random) } : { type };
  const targets = new Set(Object.entries(effects)
    .filter(([, hidden]) => hidden.type in MOVE_DIRECTIONS)
    .map(([position, hidden]) => findTarget(Number(position), hidden, board)));
  const positions = listPositions(board).filter((position) => (
    isWhiteSquare(position) && !effects[position] && !targets.has(position)
    && !(type in MOVE_DIRECTIONS && effects[findTarget(position, effect, board)])
  ));
  return { ...effects, [positions[Math.floor(random() * positions.length)]]: effect };
}

export function hideEffects(board, disabledEffects, random) {
  const isTwice = (type) => TWICE[board.name].includes(type);
  return EFFECT_TYPES
    .filter((type) => !disabledEffects.includes(type))
    .flatMap((type) => (isTwice(type) ? [type, type] : [type]))
    .reduce((effects, type) => hideEffect(effects, type, board, random), {});
}
