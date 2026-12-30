import { PAWN_RADIUS } from './geometry.js';
import { roundTenth } from './markup.js';
import { CREAM, ICE, INK, PLAYER_COLORS, WHITE } from './palette.js';

const OUTLINE = 3;

// A pawn around the origin, so that moving it is only a transform. The smallest ones get a thinner outline.
export function drawPawn(color, radius = PAWN_RADIUS) {
  const outline = roundTenth(Math.min(OUTLINE, (OUTLINE * radius) / PAWN_RADIUS));
  return `<g data-pawn="${color}"><circle r="${roundTenth(radius)}" fill="${CREAM}" stroke="${INK}" stroke-width="${outline}"/>`
    + `<circle r="${roundTenth(radius * 0.78)}" fill="${PLAYER_COLORS[color].fill}"/><circle r="${roundTenth(radius * 0.3)}" fill="${CREAM}" opacity=".6"/></g>`;
}

const FLAKE = 'M0-6V6M-5.2-3L5.2 3M5.2-3L-5.2 3';

// Over a frozen pawn: its colour still shows through the ice.
export function drawIce(radius) {
  const side = roundTenth(radius * 1.15);
  return `<g data-ice><rect x="${-side}" y="${-side}" width="${2 * side}" height="${2 * side}" rx="4" fill="${ICE}" fill-opacity=".62" stroke="${INK}" stroke-width="2"/>`
    + `<g transform="scale(${roundTenth(radius / 8)})"><path d="${FLAKE}" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/><path d="${FLAKE}" stroke="${WHITE}" stroke-width="2" stroke-linecap="round"/></g></g>`;
}

export const drawPawnIcon = (color) => `<svg viewBox="-17 -17 34 34" aria-hidden="true">${drawPawn(color, 15)}</svg>`;
