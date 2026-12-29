import { KINDS, pickValue } from './kinds.js';

// Ten still leave every number readable on a phone, and run smoothly on the family's 8" tablet.
export const MAX_DICE = 10;

const kindOrder = new Map(KINDS.map(({ id }, index) => [id, index]));

export const countDice = (dice, kind) => dice.filter((die) => die.kind === kind).length;

export const canAddDie = (dice) => dice.length < MAX_DICE;

export const canRemoveDie = (dice, kind) => dice.length > 1 && countDice(dice, kind) > 0;

export function addDie(dice, kind, random) {
  return [...dice, { kind, value: pickValue(kind, random) }].sort((a, b) => kindOrder.get(a.kind) - kindOrder.get(b.kind));
}

export function removeDie(dice, kind) {
  return dice.toSpliced(dice.findLastIndex((die) => die.kind === kind), 1);
}
