import { ART_FONT } from './board-art.js';
import { ROCKET_TARGET } from './boards.js';
import { centerOf } from './geometry.js';
import { isGood, isSpecial } from './traps.js';

const HALO = '<path d="M0-44 11-15 42-14 17 5 26 36 0 18-26 36-17 5-42-14-11-15Z" fill="#ffd23f" stroke="#21160c" stroke-width="3"/>';
const DEBUFF_MARK = '<path d="M0-30V30M-30 0H30M-21-21 21 21M21-21-21 21" stroke="#21160c" stroke-width="8" stroke-linecap="round"/><circle r="22" fill="#21160c"/><circle cx="-7" cy="-8" r="5" fill="#fff" fill-opacity=".6"/>';
const BUFF_MARK = '<circle r="28" fill="#0b8f4d" stroke="#fff" stroke-width="4"/>';
const BUBBLE_MARK = '<circle r="28" fill="#38bdf8" stroke="#fff" stroke-width="4"/><path d="M0-17 14-11V0C14 9 7 15 0 18-7 15-14 9-14 0V-11Z" fill="#fff"/>';

const LABELS = {
  bonus: ({ distance }) => `+${distance}`,
  back: ({ distance }) => `−${distance}`,
  sleep: () => 'Zz',
  bubble: () => '',
  rocket: ({ to }) => String(to),
  reset: ({ to }) => String(to),
};
const SAMPLE = { distance: 3 };
const SAMPLES = { bonus: SAMPLE, back: SAMPLE, sleep: SAMPLE, bubble: SAMPLE, rocket: { to: ROCKET_TARGET }, reset: { to: 1 } };

function bodyOf(type) {
  if (type === 'bubble') return BUBBLE_MARK;
  return isGood(type) ? BUFF_MARK : DEBUFF_MARK;
}

function effectMark(type, movement) {
  const label = LABELS[type](movement);
  return `${isSpecial(type) ? HALO : ''}${bodyOf(type)}<text y="10" font-size="${label.length > 2 ? 24 : 30}" fill="${isGood(type) ? '#fff' : '#ffd23f'}">${label}</text>`;
}

// An example of each type for the settings, drawn as it looks on the board.
export const effectIcon = (type) => `<svg viewBox="-44 -44 88 88" aria-hidden="true" font-family="${ART_FONT}" text-anchor="middle">${effectMark(type, SAMPLES[type])}</svg>`;

export const trapsSvg = (traps) => Object.entries(traps).map(([cell, { type, to }]) => {
  const { x, y } = centerOf(Number(cell));
  return `<g data-cell="${cell}" transform="translate(${x} ${y + 12})">${effectMark(type, { distance: Math.abs(to - cell), to })}</g>`;
}).join('');
