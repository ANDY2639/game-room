import { pawnIcon } from './pawn-art.js';
import { COLOR_NAMES } from './rules.js';

const lineIcon = (shapes) => `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shapes}</svg>`;

const PERSON = { label: 'Persona', description: 'una persona', icon: lineIcon('<circle cx="12" cy="7.5" r="4"/><path d="M4 21C4 15.5 7.5 13.5 12 13.5S20 15.5 20 21"/>') };
const MACHINE = { label: 'Máquina', description: 'la máquina', icon: lineIcon('<rect x="4" y="8" width="16" height="12"/><path d="M12 8V4M9 16H15M1.5 12V16M22.5 12V16"/><path d="M9 12V12.2M15 12V12.2" stroke-width="3.4"/>') };
const CROSS = lineIcon('<path d="M6 6 18 18M18 6 6 18"/>');

function kindButtonHtml(cpu, index) {
  const { label, description, icon } = cpu ? MACHINE : PERSON;
  return `<button type="button" class="kind" id="kind${index}" data-kind="${index}" data-cpu="${cpu}" aria-label="Ficha ${index + 1}: juega ${description}. Toca para cambiar">${icon}<span>${label}</span></button>`;
}

const removeButtonHtml = (index) => `<button type="button" class="remove" data-remove="${index}" aria-label="Quitar al jugador ${index + 1}">${CROSS}</button>`;

// The row of a player in the setup. The name is left empty: players write it, so it must go in as a value.
export function seatHtml({ color, cpu }, index, { isRemovable }) {
  const number = index + 1;
  return `<div class="seat"><button type="button" class="swatch" id="color${index}" data-open="${index}" aria-haspopup="dialog" aria-label="Color del jugador ${number}: ${COLOR_NAMES[color].toLowerCase()}">${pawnIcon({ seat: index, color })}</button>
    <input id="name${index}" data-index="${index}" maxlength="14" autocomplete="off" placeholder="Jugador ${number}" aria-label="Nombre del jugador ${number}">
    ${kindButtonHtml(cpu, index)}${isRemovable ? removeButtonHtml(index) : ''}</div>`;
}
