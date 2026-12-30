// The board with its pawns, and over them whatever an event shows.
import { element } from '../../../shared/dom.js';
import { getBoard } from './board.js';
import { drawBoard } from './board-art.js';
import { getMeasures, getViewBox } from './board-shape.js';
import { createBubble } from './bubble.js';
import { drawShade, drawSign } from './event-art.js';
import { placePawns } from './geometry.js';
import { SETTLE_MS } from './match-timing.js';
import { createPawnNode } from './pawn-node.js';
import { findTouchedPawn } from './pawn-touch.js';

// Around the middle of a pawn: a finger needs 48 pixels, and a little more forgives a child.
const TOUCH_REACH = 30;

export function createTable(document, { players: firstPlayers, isStill }) {
  const playerCount = firstPlayers.length;
  const board = getBoard(playerCount);
  const { viewWidth, viewHeight } = getMeasures(board);
  let players = firstPlayers;
  let offer = null;

  const pawns = players.map((player) => player.pawns.map((_, index) => createPawnNode(document, { player, number: index + 1, playerCount })));
  const pawnLayer = element(document, 'div', { className: 'parques-origin' }, pawns.flat().map(({ node }) => node));
  const boardNode = element(document, 'div', { className: 'parques-place' });
  boardNode.innerHTML = drawBoard(playerCount);
  boardNode.append(pawnLayer);

  const shade = element(document, 'div', { 'aria-hidden': 'true' });
  const liftedLayer = element(document, 'div', { className: 'parques-origin' });
  const overBoard = element(document, 'div', { className: 'parques-place pointer-events-none' });
  overBoard.innerHTML = `<svg class="overflow-visible" viewBox="${getViewBox(board)}" aria-hidden="true"></svg>`;
  const pieces = overBoard.firstElementChild;
  overBoard.append(liftedLayer);
  const signHolder = element(document, 'div', { className: 'absolute inset-0 pointer-events-none' });

  const measurePixelsPerUnit = () => boardNode.offsetWidth / viewWidth || 1;
  const findPawn = ({ player, pawn }) => pawns[player][pawn];
  const getState = ({ player, pawn }) => players[player].pawns[pawn];

  function settle(newPlayers) {
    players = newPlayers;
    placePawns(players).forEach((places, player) => places.forEach((place, pawn) => {
      pawns[player][pawn].settle(place, players[player].pawns[pawn], isStill() ? 0 : SETTLE_MS);
    }));
  }

  function closeBubble() {
    if (offer?.chosen === undefined) return;
    offer.bubble.node.remove();
    choosePawn(offer.chosen, false);
    offer.chosen = undefined;
  }

  const choosePawn = (pawn, isChosen) => findPawn({ player: offer.player, pawn }).choose(isChosen, getState({ player: offer.player, pawn }));

  function touch(pawn) {
    if (offer) offer.onTouch(pawn);
  }

  boardNode.addEventListener('click', ({ target, detail, clientX, clientY }) => {
    if (!offer) return;
    // With the keyboard the pawn is the one that has the focus.
    if (detail === 0) {
      const index = pawns[offer.player].findIndex(({ node }) => node === target);
      if (offer.pawns.includes(index)) touch(index);
      return;
    }
    const { left, top } = boardNode.getBoundingClientRect();
    const pixelsPerUnit = measurePixelsPerUnit();
    const point = { x: (clientX - left) / pixelsPerUnit - viewWidth / 2, y: (clientY - top) / pixelsPerUnit - viewHeight / 2 };
    const places = offer.pawns.map((pawn) => ({ pawn, ...findPawn({ player: offer.player, pawn }).getPlace() }));
    const touched = findTouchedPawn(point, places, TOUCH_REACH / pixelsPerUnit);
    if (touched !== null) touch(touched);
  });

  settle(players);

  return {
    board,
    boardNode,
    // Over the cards, in this order.
    overlays: [shade, overBoard, signHolder],
    settle,
    getPlace: (pawn) => findPawn(pawn).getPlace(),
    jumpPawn: (pawn, jumps, { growth = 1, duration, isPointed = false }) => findPawn(pawn).jump(jumps, { growth, duration: isStill() ? 0 : duration, isPointed }),
    boardRocket: (pawn) => findPawn(pawn).boardRocket(),
    leaveRocket: (pawn) => findPawn(pawn).leaveRocket(),
    cagePawn: (pawn) => findPawn(pawn).cage(),

    // The pawns of a player that can be touched. onTouch receives the one that was.
    offerPawns(player, indexes, onTouch) {
      offer = { player, pawns: indexes, onTouch };
      for (const pawn of indexes) findPawn({ player, pawn }).node.disabled = false;
    },
    openBubble(pawn, { values, turn, onChoose }) {
      closeBubble();
      choosePawn(pawn, true);
      const { player } = offer;
      const others = offer.pawns.filter((other) => other !== pawn).map((other) => findPawn({ player, pawn: other }).getPlace());
      const bubble = createBubble(document, {
        pawn: findPawn({ player, pawn }).getPlace(), others, values, turn, onChoose,
        table: { width: viewWidth, height: viewHeight, pixelsPerUnit: measurePixelsPerUnit() },
      });
      liftedLayer.append(bubble.node);
      bubble.place();
      Object.assign(offer, { chosen: pawn, bubble });
    },
    closeBubble,
    withdrawPawns() {
      closeBubble();
      for (const pawn of offer.pawns) findPawn({ player: offer.player, pawn }).node.disabled = true;
      offer = null;
    },

    // Darkens the match, except for some pawns.
    openScene(kind, brightPawns) {
      shade.innerHTML = drawShade(kind);
      liftedLayer.append(...brightPawns.map((pawn) => findPawn(pawn).node));
    },
    addPiece: (drawing, className = '') => pieces.insertAdjacentHTML('beforeend', `<g class="${className}">${drawing}</g>`),
    showSign(sign, jump) {
      signHolder.innerHTML = `<div class="parques-sign">${drawSign(sign, jump)}</div>`;
    },
    closeScene() {
      shade.replaceChildren();
      pieces.replaceChildren();
      signHolder.replaceChildren();
      pawnLayer.append(...pawns.flat().map(({ node }) => node));
    },
  };
}
