import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { JSDOM } from 'jsdom';
import { getBoard } from '../../www/games/parques/src/board.js';
import { getJailCenter } from '../../www/games/parques/src/board-shape.js';
import { EFFECT_TYPES } from '../../www/games/parques/src/effects.js';
import {
  drawCage, drawExplosion, drawFoundEffect, drawJailHighlight, drawLandingStars, drawShade, drawSign, drawTrail, drawTrampoline,
} from '../../www/games/parques/src/event-art.js';
import { getCenter, traceLeap } from '../../www/games/parques/src/geometry.js';

const parse = (markup) => JSDOM.fragment(markup).firstElementChild;
const readText = (node) => node.textContent.replace(/\s+/g, ' ').trim();
const BOOSTER = { kind: 'booster', title: '¡Impulso!', reason: 'Caíste en una ayuda', effect: 'Avanzas 4 casillas' };
const SOPLO = { kind: 'soplo', title: '¡Soplo!', reason: 'Ana, no mataste a Beto', effect: 'Tu ficha va a la cárcel', noise: '¡Wah, wah, wah!' };
const KINDS = [...EFFECT_TYPES, 'capture', 'shield-used'];

describe('parques signs, drawn', () => {
  it('say the same to both sides of the table, one of them upside down', () => {
    for (const sign of [SOPLO, ...KINDS.map((kind) => ({ ...BOOSTER, kind }))]) {
      const [far, near] = parse(drawSign(sign)).children;
      assert.equal(readText(far), readText(near));
      assert.ok(far.classList.contains('rotate-180') && !near.classList.contains('rotate-180'), sign.kind);
      for (const text of [sign.title, sign.reason, sign.effect]) assert.ok(readText(near).includes(text), `${sign.kind}: ${text}`);
    }
  });

  it('leave the telling to the sentence for screen readers', () => {
    assert.equal(parse(drawSign(BOOSTER)).getAttribute('aria-hidden'), 'true');
  });

  it('have a drawing for every kind', () => {
    for (const kind of KINDS) assert.ok(parse(drawSign({ ...BOOSTER, kind })).querySelector('svg path'), kind);
  });

  it('write what the mocking horn sounds like', () => {
    assert.ok(readText(parse(drawSign(SOPLO))).includes('¡Wah, wah, wah!'));
  });

  it('show only the number for the leap', () => {
    const [far, near] = parse(drawSign({ kind: 'leap', title: '¡21!' })).children;
    assert.deepEqual([readText(far), readText(near)], ['¡21!', '¡21!']);
  });

  it('write a name as it is, whatever characters it has', () => {
    const sign = parse(drawSign({ ...SOPLO, reason: '<b>Ana</b> & "Beto", no' }));
    assert.equal(sign.querySelector('b'), null);
    assert.ok(readText(sign).includes('<b>Ana</b> & "Beto", no'));
  });
});

describe('parques sign of the leap', () => {
  // Half the size of the sign on the tablet, in board units.
  const HALF_WIDTH = 189;
  const HALF_HEIGHT = 170;
  const CENTERS = { bottom: { x: 0, y: 185 }, top: { x: 0, y: -185 }, left: { x: -230, y: 0 }, right: { x: 230, y: 0 } };
  const isCovered = ({ x, y }, center) => Math.abs(x - center.x) < HALF_WIDTH && Math.abs(y - center.y) < HALF_HEIGHT;

  it('never hides where a pawn leaps from, nor where it lands', () => {
    for (const playerCount of [4, 6]) {
      const board = getBoard(playerCount);
      for (const color of board.armColors) {
        for (let from = 0; from + 21 <= board.starProgress; from += 1) {
          const jump = traceLeap(getCenter(board, color, from), getCenter(board, color, from + 21));
          const { place } = parse(drawSign({ kind: 'leap', title: '¡21!' }, jump)).dataset;
          for (const point of [jump.start, jump.end]) assert.ok(!isCovered(point, CENTERS[place]), `${playerCount} ${color} ${from}: ${place}`);
        }
      }
    }
  });
});

describe('parques event pieces', () => {
  const board = getBoard(4);
  const readPlace = (markup) => parse(`<svg>${markup}</svg>`).firstElementChild.getAttribute('transform');

  it('go where they are asked to', () => {
    const point = { x: 12, y: -34.56 };
    const drawings = [drawExplosion, drawTrampoline, drawLandingStars, drawCage, (center) => drawFoundEffect(center, 'mine')];
    for (const draw of drawings) assert.equal(readPlace(draw(point)), 'translate(12 -34.6)');
  });

  it('mark the jail of the colour', () => {
    const { x, y } = getJailCenter(board, 'blue');
    assert.equal(readPlace(drawJailHighlight(board, 'blue')), `translate(${Math.round(x * 10) / 10} ${Math.round(y * 10) / 10})`);
  });

  it('draw the trail of the jumps', () => {
    const trail = JSDOM.fragment(`<svg>${drawTrail([{ start: { x: 0, y: 0 }, control: { x: 5, y: -20 }, end: { x: 10, y: 0 } }], '#fff')}</svg>`);
    for (const path of trail.querySelectorAll('path')) assert.equal(path.getAttribute('d'), 'M0 0Q5 -20 10 0');
  });

  it('show what was found, in a different way for each help and each trap', () => {
    const found = EFFECT_TYPES.map((type) => drawFoundEffect({ x: 0, y: 0 }, type));
    assert.equal(new Set(found).size, EFFECT_TYPES.length);
  });

  it('close the bars over the board only for the special trap', () => {
    const hasBars = (kind) => parse(drawShade(kind)).className.includes('bg-jail-bars');
    assert.deepEqual(['jail', 'mine', 'soplo', 'capture'].map(hasBars), [true, false, false, false]);
  });
});
