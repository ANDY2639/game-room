import { ART_FONT } from './board-art.js';
import { colorOf } from './rules.js';

const BUBBLE = '<g class="bubble"><circle cy="-4" r="44" fill="#7dd3fc" fill-opacity=".35" stroke="#0ea5e9" stroke-width="4"/><path d="M-29-18A32 32 0 0 1-8-35" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/><circle cx="25" cy="18" r="4" fill="#fff"/></g>';

const pawnShape = (player) => `<ellipse class="ground" cx="4" cy="25" rx="24" ry="8" fill="#21160c" fill-opacity=".35"/>
  <path d="M-21 22C-21 8-9 6-8-8H8C9 6 21 8 21 22 21 30-21 30-21 22Z" fill="${colorOf(player)}" stroke="#fff" stroke-width="3"/>
  <circle cy="-18" r="14" fill="${colorOf(player)}" stroke="#fff" stroke-width="3"/><circle cx="-5" cy="-23" r="4" fill="#fff" fill-opacity=".65"/>
  <text y="22" text-anchor="middle" font-size="21" fill="#fff">${player.seat + 1}</text>`;

// The pawn beside a name, in the setup and in the list of players.
export const pawnIcon = (player) => `<svg class="pawn" viewBox="-28 -36 58 72" aria-hidden="true" font-family="${ART_FONT}">${pawnShape(player)}${BUBBLE}</svg>`;

// The pawn on the board, with the ring that marks whose turn it is.
export const boardPawnSvg = (player) => `<g><ellipse class="ring ground" cy="24" rx="37" ry="16"/>${pawnShape(player)}${BUBBLE}</g>`;
