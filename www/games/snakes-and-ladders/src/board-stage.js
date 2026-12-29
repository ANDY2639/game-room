import { BOARD_VIEW_BOX, boardSvg } from './board-art.js';
import { trapsSvg } from './effect-art.js';
import { explosionSvg, glowSvg, popSvg, poppedBubbleSvg, starsSvg, trampolineSvg } from './flash-art.js';
import { centerOf, restingSpot } from './geometry.js';
import { jumpsSvg } from './jump-art.js';
import { bannerSvg, shoutSvg, signSvg } from './message-art.js';
import { boardPawnSvg } from './pawn-art.js';
import { wait } from './wait.js';

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';
const PAWN_BASE = 26;
const FLASH_MS = 900;
const TRAMPOLINE_MS = 1500;

// The board and everything that moves over it.
export function createBoardStage(document, { settings }) {
  const view = document.defaultView;
  const board = document.getElementById('board');
  board.setAttribute('viewBox', BOARD_VIEW_BOX);
  board.innerHTML = boardSvg();
  const [jumpLayer, trapLayer, floorLayer, pawnLayer, popLayer, messageLayer] = ['jumps', 'reveal', 'fx', 'pawns', 'pops', 'shout']
    .map((id) => document.getElementById(id));
  let spots = [];

  function placePawn(index, { x, y, scale = 1, lift = 0, sx = scale, sy = scale, turn = 0 }) {
    const pawn = pawnLayer.children[index];
    spots[index] = { x, y };
    // A squashed pawn rests on its base, and its shadow stays on the ground.
    pawn.setAttribute('transform', `translate(${x} ${y - lift + PAWN_BASE * (scale - sy)}) rotate(${turn}) scale(${sx} ${sy})`);
    for (const shape of pawn.querySelectorAll('.ground')) {
      shape.setAttribute('transform', `translate(0 ${lift / sy})`);
      shape.style.visibility = Math.abs(turn) > 35 ? 'hidden' : '';
    }
  }

  function settlePawns(players) {
    for (const index of players.keys()) placePawn(index, restingSpot(players, index));
  }

  const setShielded = (index, isShielded) => pawnLayer.children[index].classList.toggle('shielded', isShielded);

  function flash(layer, svg, ms = FLASH_MS) {
    if (!settings.effects) return;
    const holder = document.createElementNS(SVG_NAMESPACE, 'g');
    holder.innerHTML = svg;
    layer.append(holder);
    setTimeout(() => holder.remove(), ms);
  }

  function animatePawn(index, { path, ms, pose, onStretch = () => {} }, signal) {
    const points = [spots[index], ...path];
    return new Promise((resolve) => {
      let start;
      let completed = 0;
      const drawFrame = (now) => {
        if (signal.aborted) return;
        start ??= now;
        const total = Math.min(1, (now - start) / ms);
        const position = total * path.length;
        const stretch = Math.min(path.length - 1, Math.floor(position));
        const part = position - stretch;
        const from = points[stretch];
        const to = points[stretch + 1];
        placePawn(index, { x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part, ...pose(part, stretch, total) });
        while (completed < Math.floor(position)) {
          onStretch(completed);
          completed += 1;
        }
        if (total < 1) {
          view.requestAnimationFrame(drawFrame);
          return;
        }
        placePawn(index, path.at(-1));
        resolve();
      };
      view.requestAnimationFrame(drawFrame);
    });
  }

  return {
    showMatch({ jumps, players }) {
      jumpLayer.innerHTML = jumpsSvg(jumps);
      pawnLayer.innerHTML = players.map(boardPawnSvg).join('');
      spots = [];
      messageLayer.innerHTML = '';
      settlePawns(players);
    },
    settlePawns,
    setShielded,
    // activeIndex: whose turn it is, or null when nobody can throw.
    update({ players, traps, activeIndex, areTrapsVisible }) {
      trapLayer.innerHTML = areTrapsVisible ? trapsSvg(traps) : '';
      for (const [index, player] of players.entries()) {
        pawnLayer.children[index].classList.toggle('active', index === activeIndex);
        setShielded(index, Boolean(player.shield));
      }
    },

    // Takes the pawn along the path; the pose brings it to life and onStretch tells of every stretch completed.
    async movePawn(index, move, signal) {
      if (settings.effects) return animatePawn(index, move, signal);
      placePawn(index, move.path.at(-1));
      return wait(200, signal);
    },

    fadeJumps: () => jumpLayer.classList.toggle('leaving', settings.effects),
    replaceJumps(jumps) {
      jumpLayer.classList.remove('leaving');
      jumpLayer.innerHTML = jumpsSvg(jumps);
    },

    showLanding(cell, text, color) {
      flash(floorLayer, glowSvg(centerOf(cell), color));
      flash(popLayer, popSvg(centerOf(cell), text, color));
    },
    showStars: (spot) => flash(popLayer, starsSvg(spot)),
    showPoppedBubble: (spot) => flash(popLayer, poppedBubbleSvg(spot)),
    showTrampoline: (spot) => flash(floorLayer, trampolineSvg(spot), TRAMPOLINE_MS),
    showExplosion: (spot) => flash(floorLayer, explosionSvg(spot)),

    showBanner({ label, name }, color) {
      messageLayer.innerHTML = bannerSvg(label, color);
      document.getElementById('bannerName').textContent = name;
    },
    showShout(cue, spot) {
      messageLayer.innerHTML = shoutSvg(cue, spot);
    },
    showSign(isGood, message) {
      messageLayer.innerHTML = signSvg(isGood, message);
    },
  };
}
