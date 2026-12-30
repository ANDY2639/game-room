import { GOAL } from './rules.js';

// The player reads "ayuda" and "trampa"; the code says buff and debuff.
export const SAVED_MESSAGE = { title: '¡Te salvaste!', cause: 'Tu burbuja explotó', effect: 'Te protegió de la trampa' };

// Where a player of a pending match is, and who plays when it goes on.
export const describePlace = (pos) => (pos ? `Casilla ${pos}` : 'Inicio');
export const describeNextTurn = (name) => `Le toca a ${name}`;

// What the sign says, so nobody wonders what happened.
export function trapMessage({ cell, type, to }) {
  const distance = Math.abs(to - cell);
  const cells = `${distance} casilla${distance === 1 ? '' : 's'}`;
  const messages = {
    rocket: { title: '¡Supercohete!', cause: 'Caíste en la superayuda', effect: `Subes hasta la casilla ${to}` },
    reset: { title: '¡Megatrampa!', cause: 'Caíste en la peor trampa', effect: `Vuelves a la casilla ${to}` },
    bubble: { title: '¡Burbuja!', cause: 'Caíste en una ayuda', effect: 'Te salva de la próxima trampa' },
    bonus: { title: '¡Ayuda!', cause: 'Caíste en una ayuda', effect: `Avanzas ${cells}` },
    sleep: { title: '¡Trampa!', cause: 'Caíste en una trampa', effect: 'Pierdes tu próximo turno' },
    back: { title: '¡Trampa!', cause: 'Caíste en una trampa', effect: `Retrocedes ${cells}` },
  };
  return messages[type];
}

function describeMove(name, die, steps) {
  const landing = steps.at(-1);
  if (landing === GOAL) return `${name} sacó ${die} y llegó justo a 100.`;
  return `${name} sacó ${die} y ${steps.includes(GOAL) ? 'rebotó' : 'llegó'} a ${landing}.`;
}

function describeTrap(trap, blocked) {
  if (!trap) return '';
  const { cause, effect } = trapMessage(trap);
  return ` ${cause}. ${blocked ? 'La burbuja evitó la trampa' : effect}.`;
}

function describeJump(jump) {
  if (!jump) return '';
  return jump.kind === 'ladder' ? ` ¡Escalera! Sube a ${jump.to}.` : ` ¡Serpiente! Baja a ${jump.to}.`;
}

// The whole turn in words, for screen readers.
export function describeTurn(name, die, { steps, trap, blocked, jump, again }) {
  return describeMove(name, die, steps) + describeTrap(trap, blocked) + describeJump(jump) + (again ? ' Repite turno.' : '');
}
