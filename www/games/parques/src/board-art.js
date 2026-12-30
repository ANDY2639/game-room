// The boards, drawn as SVG text. The pawns of a match are drawn apart, so that moving one never redraws the board.
import { getBoard, getExitColor, isExit, isSafeSquare, listPositions } from './board.js';
import {
  countLaneSquares, getJailCenter, getJailGroundPath, getLaneSquare, getMeasures, getPointOnCircle, getTablePath, getTrackSquare, getViewBox, ORIGIN,
} from './board-shape.js';
import { listJailPlaces } from './geometry.js';
import { drawAt, formatPoint, roundTenth } from './markup.js';
import { INK, PLAYER_COLORS, SAFE_TINT, SQUARE_CREAM, STAR_ORANGE, WOOD } from './palette.js';
import { drawPawn } from './pawn-art.js';
import { BOARD_NAMES } from './wording.js';

// Steps after each exit with an arrow: the first points to the centre, the second away from it.
const INWARD_ARROW_STEP = 1;
const OUTWARD_ARROW_STEP = 10;

const BOARD_LABELS = {
  four: 'Tablero de parqués para cuatro, con esquinas redondas y caminos en curva',
  six: 'Tablero de parqués para seis, en hexágono de puntas redondas y caminos en curva',
};

function getSquareFill(board, position) {
  if (isExit(position)) return PLAYER_COLORS[getExitColor(board, position)].tint;
  return isSafeSquare(position) ? SAFE_TINT : SQUARE_CREAM;
}

function drawSquares(board) {
  const track = listPositions(board).map((position) => (
    `<path data-square="${position}" d="${getTrackSquare(board, position).path}" fill="${getSquareFill(board, position)}"/>`));
  const lanes = board.armColors.flatMap((color) => Array.from({ length: countLaneSquares(board) }, (_, index) => (
    `<path data-lane="${color}" d="${getLaneSquare(board, color, index + 1).path}" fill="${PLAYER_COLORS[color].fill}"/>`)));
  return [...track, ...lanes].join('');
}

function drawWord({ center, outwardTurn }, word) {
  return `<text transform="translate(${formatPoint(center)}) rotate(${outwardTurn})">${word}</text>`;
}

function drawWords(board) {
  const words = listPositions(board).flatMap((position) => {
    if (isExit(position)) return drawWord(getTrackSquare(board, position), 'Salida');
    return isSafeSquare(position) ? drawWord(getTrackSquare(board, position), 'Seguro') : [];
  });
  return `<g fill="${INK}" font-family="'Lilita One', sans-serif" font-size="${getMeasures(board).wordSize}" text-anchor="middle" dominant-baseline="central">${words.join('')}</g>`;
}

function drawArrow({ center, outwardTurn }, extraTurn) {
  return `<path data-arrow d="M0 -10L18 9H-18z" transform="translate(${formatPoint(center)}) rotate(${outwardTurn + extraTurn})" fill="${INK}"/>`;
}

function drawArrows(board) {
  return listPositions(board).filter(isExit).map((exit) => (
    drawArrow(getTrackSquare(board, exit + INWARD_ARROW_STEP), 0) + drawArrow(getTrackSquare(board, exit + OUTWARD_ARROW_STEP), 180))).join('');
}

function drawJail(board, color) {
  const { jailRadius } = getMeasures(board);
  const inside = jailRadius - 10;
  const bars = [-0.5, 0, 0.5].map((shift) => {
    const reach = inside * Math.sqrt(1 - shift ** 2);
    return `M${formatPoint({ x: shift * inside, y: -reach })}V${roundTenth(reach)}`;
  });
  return `<g data-jail="${color}" transform="translate(${formatPoint(getJailCenter(board, color))})"><circle r="${jailRadius}" fill="${INK}"/>`
    + `<circle r="${jailRadius - 6}" fill="${SQUARE_CREAM}" stroke="${WOOD}" stroke-width="7"/><path d="${bars.join('')}" stroke="${INK}" stroke-width="5" opacity=".22"/></g>`;
}

function drawGoal(board) {
  const { goalRadius } = getMeasures(board);
  const starRadius = goalRadius * 0.7;
  const points = Array.from({ length: 10 }, (_, index) => (
    formatPoint(getPointOnCircle(ORIGIN, starRadius * (index % 2 ? 0.43 : 1), index * 36 - 90))));
  return `<circle r="${goalRadius}" fill="${SQUARE_CREAM}" stroke="${INK}" stroke-width="4"/>`
    + `<polygon data-star points="${points.join(' ')}" fill="${STAR_ORANGE}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
}

// The name keeps two boards on one page from cutting their edges with the same shape.
function drawTable({ board, name, label, details }) {
  const id = `parques-${name}-${board.name}`;
  const table = getTablePath(board);
  const jailGrounds = board.armColors.map((color) => `<path d="${getJailGroundPath(board, color)}" fill="${PLAYER_COLORS[color].fill}" stroke="none"/>`);
  return `<svg viewBox="${getViewBox(board)}" role="img" aria-label="${label}"><defs><clipPath id="${id}"><path d="${table}"/></clipPath></defs>`
    + `<g clip-path="url(#${id})" stroke="${INK}" stroke-width="3">${jailGrounds.join('')}${drawSquares(board)}</g>`
    + `<path d="${table}" fill="none" stroke="${INK}" stroke-width="6"/>${drawArrows(board)}${drawGoal(board)}`
    + `${board.armColors.map((color) => drawJail(board, color)).join('')}${details}</svg>`;
}

// The small board of the setup screen, with the pawns of every player, given by their colours, waiting in jail.
export function drawBoardPreview(colors, pawnCount) {
  const board = getBoard(colors.length);
  const pawns = colors.flatMap((color) => (
    listJailPlaces(board, color, pawnCount).map((place) => drawAt(place, drawPawn(color, place.radius)))));
  return drawTable({ board, name: 'preview', label: BOARD_NAMES[board.name], details: pawns.join('') });
}

export function drawBoard(playerCount) {
  const board = getBoard(playerCount);
  return drawTable({ board, name: 'board', label: BOARD_LABELS[board.name], details: drawWords(board) });
}
