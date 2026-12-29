import { getKind } from './kinds.js';

const MOST_ADDENDS_SHOWN = 4;

export const sumDice = (dice) => dice.reduce((total, { value }) => total + value, 0);

const areAlike = (die, other) => die.kind === other.kind && die.value === other.value;

// Positions of every die that shares its kind and its number with another one.
export function findDoubles(dice) {
  return dice.flatMap((die, index) => (dice.some((other, otherIndex) => otherIndex !== index && areAlike(die, other)) ? [index] : []));
}

const writeSum = (dice) => dice.map(({ value }) => value).join(' + ');

export function describeResult(dice) {
  const total = String(sumDice(dice));
  if (dice.length === 1) return { lead: '', total };
  return { lead: dice.length <= MOST_ADDENDS_SHOWN ? `${writeSum(dice)} =` : 'Total', total };
}

export function announceResult(dice) {
  const { lead, total } = describeResult(dice);
  const cheer = findDoubles(dice).length ? '. ¡Doble!' : '';
  return `Resultado: ${lead} ${total}`.replace('  ', ' ') + cheer;
}

function labelThrow(dice) {
  if (dice.length === 1) return `1 ${getKind(dice[0].kind).name}`;
  return dice.length <= MOST_ADDENDS_SHOWN ? writeSum(dice) : `${dice.length} dados`;
}

export function describeThrow(dice) {
  const isDouble = findDoubles(dice).length > 0;
  return { label: labelThrow(dice) + (isDouble ? ', doble' : ''), total: String(sumDice(dice)), isDouble };
}
