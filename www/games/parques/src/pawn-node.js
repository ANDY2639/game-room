// One pawn on the board: an element of its own, so that moving it is only a transform.
import { element } from '../../../shared/dom.js';
import { getBoard, JAIL } from './board.js';
import { ORIGIN } from './board-shape.js';
import { drawEffectIcon } from './effect-icons.js';
import { drawCage, drawRocket } from './event-art.js';
import { moveTo } from './markup.js';
import { INK, MANGO } from './palette.js';
import { drawIce, drawPawn } from './pawn-art.js';
import { listFrames } from './pawn-motion.js';

const RING_MARGIN = 8;

const placeOver = ({ scale = 1, angle = 0, ...point }) => `${moveTo(point)} scale(${scale}) rotate(${angle}deg)`;

function describePawn({ progress, hasShield, freeze }, playerCount) {
  const place = {
    [JAIL]: 'en la cárcel',
    [getBoard(playerCount).starProgress]: 'en la meta',
  }[progress] ?? `lleva ${progress} casillas`;
  return [place, ...(hasShield ? ['con escudo'] : []), ...(freeze ? ['congelada'] : [])].join(', ');
}

// At a corner, so that the colour of the pawn still shows.
function drawShield(radius) {
  const side = radius * 1.4;
  return `<svg data-shield x="0" y="${-side}" width="${side}" height="${side}" style="--color-content: ${INK}">${drawEffectIcon('shield')}</svg>`;
}

export function createPawnNode(document, { player, number, playerCount }) {
  const node = element(document, 'button', { className: 'parques-pawn', type: 'button', disabled: '' });
  let place;
  let drawn;
  let isChosen = false;

  function draw(pawn) {
    const { radius } = place;
    const ring = isChosen ? `<circle r="${radius + RING_MARGIN}" fill="${MANGO}" stroke="${INK}" stroke-width="3"/>` : '';
    const drawing = `<svg viewBox="-17 -17 34 34" aria-hidden="true">${ring}${drawPawn(player.color, radius)}${pawn.freeze ? drawIce(radius) : ''}${pawn.hasShield ? drawShield(radius) : ''}</svg>`;
    if (drawing !== drawn) node.innerHTML = drawing;
    drawn = drawing;
    node.setAttribute('aria-label', `Ficha ${number} de ${player.name}: ${describePawn(pawn, playerCount)}`);
  }

  const goTo = (point) => { node.style.transform = placeOver(point); };

  return {
    node,
    getPlace: () => place,
    // Puts the pawn where it belongs, with its size and its shield.
    settle(newPlace, pawn, duration) {
      const start = place;
      const hasMoved = start && (start.x !== newPlace.x || start.y !== newPlace.y);
      place = newPlace;
      draw(pawn);
      goTo(place);
      if (hasMoved && duration) node.animate([{ transform: placeOver(start) }, { transform: placeOver(place) }], { duration });
    },
    // isPointed turns it towards where it goes.
    jump(jumps, { growth, duration, isPointed }) {
      place = { ...place, ...jumps.at(-1).end };
      goTo(place);
      if (duration) node.animate(listFrames(jumps, growth).map(({ angle, ...frame }) => ({ transform: placeOver(isPointed ? { ...frame, angle } : frame) })), { duration });
    },
    choose(value, pawn) {
      isChosen = value;
      draw(pawn);
    },
    boardRocket: () => node.firstElementChild.insertAdjacentHTML('afterbegin', drawRocket()),
    leaveRocket: () => node.querySelector('[data-rocket]').remove(),
    // Until the pawn is drawn again.
    cage() {
      node.firstElementChild.insertAdjacentHTML('beforeend', drawCage(ORIGIN));
      drawn = null;
    },
  };
}
