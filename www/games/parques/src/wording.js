// What the signs say and, for screen readers, a sentence for each thing that happens in a turn.
// The player reads "ayuda" and "trampa"; the code says buff and debuff.
import { BUFFS, SPECIAL_EFFECTS } from './effects.js';

export const EFFECT_NAMES = {
  shield: 'Escudo', booster: 'Impulso', 'extra-roll': 'Tira otra vez', 'golden-dice': 'Dado dorado', swap: 'Cambio de lugar', rocket: 'Supercohete',
  mine: 'Mina', sleep: 'A dormir', freeze: 'Ficha congelada', 'bad-dice': 'Dado malo', exit: 'A la salida', jail: 'A la cárcel',
};
export const COLOR_NAMES = { red: 'rojo', green: 'verde', blue: 'azul', orange: 'naranja', purple: 'morado', yellow: 'amarillo' };
export const BOARD_NAMES = { four: 'Tablero para cuatro', six: 'Tablero para seis' };
const SAVED_FROM = {
  mine: 'de la mina', sleep: 'de dormir', freeze: 'de congelarte', 'bad-dice': 'del dado malo', exit: 'de volver a la salida', jail: 'de la cárcel',
};
const NOBODY_TO_SWAP = 'No hay con quién cambiar';
const SPENT_SHIELD = 'El escudo se gastó';
const ROLL_AGAIN = '¡Vuelves a tirar!';

// For whoever has no name.
export const describeTurn = (turn) => `Jugador ${turn + 1}`;

const listFormat = new Intl.ListFormat('es', { type: 'conjunction' });
const countThings = (count, thing) => `${count} ${thing}${count === 1 ? '' : 's'}`;
const countSquares = (count) => countThings(count, 'casilla');
export const countPawns = (count) => countThings(count, 'ficha');

// "a Ana", "2 fichas de Ana", "a Ana y a Beto".
function describeVictims(pawns, players) {
  const owners = [...new Set(pawns.map(({ player }) => player))];
  return listFormat.format(owners.map((owner) => {
    const count = pawns.filter(({ player }) => player === owner).length;
    return count === 1 ? `a ${players[owner].name}` : `${countPawns(count)} de ${players[owner].name}`;
  }));
}

function describePlace(type) {
  const kind = BUFFS.includes(type) ? 'ayuda' : 'trampa';
  return SPECIAL_EFFECTS.includes(type) ? `en la ${kind} especial` : `en una ${kind}`;
}

// next is what the effect did: a mine may stop before its full distance, and a swap may find nobody.
const FOUND_OUTCOMES = {
  shield: () => 'Te salva una vez',
  booster: (next) => `Avanzas ${countSquares(next.steps.length)}`,
  'extra-roll': () => ROLL_AGAIN,
  'golden-dice': () => 'Tu próximo tiro: solo 4, 5 o 6',
  swap: (next, players) => (next?.type === 'swap' ? `Cambias con ${players[next.rival.player].name}` : NOBODY_TO_SWAP),
  rocket: () => 'Vas directo a tu recta final',
  mine: (next) => `Retrocedes ${countSquares(next.steps.length)}`,
  sleep: () => 'Pierdes un turno',
  freeze: () => 'No se mueve en tu próximo turno',
  'bad-dice': () => 'Tu próximo tiro: solo 1, 2 o 3',
  exit: () => 'Tu ficha vuelve a empezar desde la salida',
  jail: () => 'Tu ficha queda presa',
};

const SIGNS = {
  move: ({ isLeap }) => (isLeap ? { kind: 'leap', title: '¡21!' } : null),
  // When a shield stops the trap, the sign of the shield tells it all.
  found: ({ effect: { type } }, players, next) => (next?.type === 'shield-used' ? null : {
    kind: type, title: `¡${EFFECT_NAMES[type]}!`, reason: `Caíste ${describePlace(type)}`, effect: FOUND_OUTCOMES[type](next, players),
  }),
  'shield-used': ({ player, against }, players) => (against === 'capture'
    ? { kind: 'shield-used', title: '¡Se salvó!', reason: `El escudo salvó a ${players[player].name}`, effect: SPENT_SHIELD }
    : { kind: 'shield-used', title: '¡Te salvaste!', reason: `Tu escudo te salvó ${SAVED_FROM[against]}`, effect: SPENT_SHIELD }),
  capture: ({ player, captured }, players) => ({
    kind: 'capture', title: '¡Pum!', reason: `${players[player].name} mató ${describeVictims(captured, players)}`, effect: ROLL_AGAIN,
  }),
  soplo: ({ player, spared }, players) => ({
    kind: 'soplo', title: '¡Soplo!', reason: `${players[player].name}, no mataste ${describeVictims(spared, players)}`,
    effect: 'Tu ficha va a la cárcel', noise: '¡Wah, wah, wah!',
  }),
};

// The sign of each event, in the same order, or null for the ones without a sign.
export const describeSigns = (events, players) => events.map((event, index) => SIGNS[event.type]?.(event, players, events[index + 1]) ?? null);

function describeTriesLeft(count) {
  if (count === 0) return 'No le quedan intentos.';
  return count === 1 ? 'Le queda 1 intento.' : `Le quedan ${count} intentos.`;
}

function describeMove({ cause, isLeap, value, steps }, name) {
  if (cause === 'booster') return `El impulso lleva su ficha ${countSquares(steps.length)} adelante.`;
  if (cause === 'mine') return `La mina devuelve su ficha ${countSquares(steps.length)}.`;
  if (cause === 'rocket') return 'El supercohete lleva su ficha directo a su recta final.';
  if (cause === 'exit') return 'Su ficha vuelve a empezar desde la salida.';
  return `${name} ${isLeap ? 'salta' : 'avanza'} ${countSquares(value)}.`;
}

// What no other event tells after it.
const FOUND_DETAILS = {
  'golden-dice': 'En su próximo tiro solo sale 4, 5 o 6.',
  'bad-dice': 'En su próximo tiro solo sale 1, 2 o 3.',
  freeze: 'No se mueve en su próximo turno.',
  swap: `${NOBODY_TO_SWAP}.`,
};

function describeFound({ effect: { type } }, name, players, next) {
  const isTold = next?.type === 'shield-used' || next?.type === 'swap';
  const detail = isTold ? undefined : FOUND_DETAILS[type];
  return `${name} cae ${describePlace(type)}: ${EFFECT_NAMES[type]}.${detail ? ` ${detail}` : ''}`;
}

const DICE_NAMES = { golden: 'dado dorado', bad: 'dado malo' };

const SENTENCES = {
  'jail-try': ({ triesLeft }, name) => `${name} no sacó doble. ${describeTriesLeft(triesLeft)}`,
  'jail-exit': ({ pawns }, name) => `${name} saca ${countPawns(pawns.length)} de la cárcel.`,
  'no-move': (_, name) => `${name} no puede mover.`,
  move: describeMove,
  capture: ({ captured }, name, players) => `${name} mató ${describeVictims(captured, players)}.`,
  'shield-used': (_, name) => `El escudo salvó a ${name} y se gastó.`,
  found: describeFound,
  swap: ({ rival }, name, players) => `La ficha de ${name} cambia de lugar con una de ${players[rival.player].name}.`,
  thaw: (_, name) => `La ficha de ${name} se descongela.`,
  'dice-spent': ({ dice }, name) => `${name} gastó el ${DICE_NAMES[dice]}.`,
  jailed: (_, name) => `La ficha de ${name} va a la cárcel.`,
  star: (_, name) => `Una ficha de ${name} llega a la meta.`,
  soplo: ({ spared }, name, players) => `¡Soplo! ${name} no mató ${describeVictims(spared, players)}. Su ficha va a la cárcel.`,
  'extra-roll': (_, name) => `${name} vuelve a tirar.`,
  'turn-skipped': (_, name) => `${name} está durmiendo y pierde el turno.`,
  'next-turn': (_, name) => `Le toca a ${name}.`,
  win: (_, name) => `¡Ganó ${name}!`,
};

// A sentence for each event, in the same order.
export const describeEvents = (events, players) => events.map((event, index) => (
  SENTENCES[event.type](event, players[event.player].name, players, events[index + 1])));
