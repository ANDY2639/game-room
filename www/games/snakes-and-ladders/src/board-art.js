import { centerOf } from './geometry.js';
import { jumpsSvg } from './jump-art.js';
import { cellAt, GOAL, JUMPS } from './rules.js';

export const ART_FONT = 'Lilita One,Nunito,sans-serif';

const EDGE = 12;
const FRAME_START = -EDGE;
const FRAME_SIZE = 1000 + 2 * EDGE;
export const BOARD_VIEW_BOX = `${FRAME_START} ${FRAME_START} ${FRAME_SIZE} ${FRAME_SIZE}`;

function cellColor(cell) {
  if (cell === GOAL) return '#ff5d47';
  const { col, row } = cellAt(cell);
  return (col + row) % 2 ? '#fff0c9' : '#ffc95c';
}

function cellSvg(cell) {
  const { x, y } = centerOf(cell);
  const star = cell === GOAL ? `<path transform="translate(${x} ${y + 12}) scale(1.5)" fill="#fff0c9" d="M0-20 6-7 20-6 9 4 13 18 0 10-13 18-9 4-20-6-6-7Z"/>` : '';
  return `<rect x="${x - 50}" y="${y - 50}" width="100" height="100" fill="${cellColor(cell)}"/>${star}`;
}

function numberSvg(cell) {
  const { x, y } = centerOf(cell);
  return `<text x="${x - 43}" y="${y - 23}">${cell}</text>`;
}

const eachCell = (draw) => Array.from({ length: GOAL }, (_, index) => draw(index + 1)).join('');

export const coverSvg = () => eachCell(cellSvg) + jumpsSvg(JUMPS);

// The numbers go over the ladders and snakes, so they are never covered.
export const boardSvg = () => `<defs><pattern id="weave" width="40" height="20" patternUnits="userSpaceOnUse"><rect width="40" height="20" fill="#21160c"/><path d="M0 20 10 0H20L10 20ZM20 0H30L40 20H30Z" fill="#fff0c9"/></pattern></defs>
  <rect x="${FRAME_START}" y="${FRAME_START}" width="${FRAME_SIZE}" height="${FRAME_SIZE}" fill="url(#weave)"/>${eachCell(cellSvg)}<g id="jumps"></g>
  <g id="reveal" font-family="${ART_FONT}" font-size="30" text-anchor="middle"></g><g id="fx"></g>
  <g font-family="${ART_FONT}" font-size="25" fill="#4a2c08" stroke="#fff0c9" stroke-width="6" stroke-linejoin="round" paint-order="stroke">${eachCell(numberSvg)}</g>
  <g id="pawns" font-family="${ART_FONT}"></g>
  <g id="pops" font-family="${ART_FONT}" font-size="66" text-anchor="middle" stroke="#fff" stroke-width="12" stroke-linejoin="round" paint-order="stroke"></g>
  <g id="shout" font-family="${ART_FONT}" font-size="104" text-anchor="middle" stroke="#21160c" stroke-width="20" stroke-linejoin="round" paint-order="stroke" pointer-events="none"></g>`;
