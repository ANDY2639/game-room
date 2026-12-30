// What the cards of the players say.
import { getBoard, isOnBoard, JAIL } from './board.js';
import { findSpecialDice, JAIL_TRIES } from './match.js';
import { countPawns, EFFECT_NAMES } from './wording.js';

// What stays active for a player, named after the effect that brought it.
const STATES = [
  { type: 'shield', text: 'Escudo listo', isOn: ({ pawns }) => pawns.some(({ hasShield }) => hasShield) },
  { type: 'freeze', text: EFFECT_NAMES.freeze, isOn: ({ pawns }) => pawns.some(({ freeze }) => freeze) },
  { type: 'sleep', text: 'Duerme 1 turno', isOn: ({ isAsleep }) => isAsleep },
  { type: 'golden-dice', text: EFFECT_NAMES['golden-dice'], isOn: ({ nextDice }) => nextDice === 'golden' },
  { type: 'bad-dice', text: EFFECT_NAMES['bad-dice'], isOn: ({ nextDice }) => nextDice === 'bad' },
];

export const listStates = (player) => STATES.filter(({ isOn }) => isOn(player)).map(({ type, text }) => ({ type, text }));

// How many pawns a player has in jail and in the star, a line for each.
export function describeStanding({ pawns }, playerCount) {
  const { starProgress } = getBoard(playerCount);
  const countOn = (square) => pawns.filter(({ progress }) => progress === square).length;
  const [jailed, arrived] = [countOn(JAIL), countOn(starProgress)];
  return [
    ...(jailed ? [`${countPawns(jailed)} en la cárcel`] : []),
    ...(arrived ? [`${countPawns(arrived)} en la meta`] : []),
  ];
}

export const describeThrow = ({ name }, dice) => `${name} sacó ${dice.join(' y ')}.`;

function needsDouble({ players, turn }) {
  const { pawns } = players[turn];
  return pawns.some(({ progress }) => progress === JAIL) && !pawns.some(({ progress }) => isOnBoard(getBoard(players.length), progress));
}

export const DOUBLE_HEADLINE = '¡Doble!';
const DICE_HEADLINES = { golden: `¡${EFFECT_NAMES['golden-dice']}!`, bad: EFFECT_NAMES['bad-dice'] };

// Before a roll. reasons are the ones of the extra roll, when it is one.
export function describeRollPrompt(match, reasons = []) {
  const { isMachine } = match.players[match.turn];
  const attempt = `Intento ${match.jailTries + 1} de ${JAIL_TRIES}`;
  const headline = DICE_HEADLINES[findSpecialDice(match)] ?? (reasons.includes('double') ? DOUBLE_HEADLINE : '');
  if (reasons.length) return { headline, instruction: `Vuelves a tirar${needsDouble(match) ? `. ${attempt}` : ''}` };
  if (needsDouble(match)) return { headline, instruction: `Saca un doble. ${attempt}` };
  return { headline, instruction: isMachine ? 'Juega la máquina' : 'Te toca' };
}
