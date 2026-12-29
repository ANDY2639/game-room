import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { JSDOM } from 'jsdom';
import { bindCarousel, scrollEdges } from '../www/src/carousel.js';

describe('scrollEdges', () => {
  const at = (scrollLeft, clientWidth = 1000, scrollWidth = 2000) => scrollEdges({ scrollLeft, clientWidth, scrollWidth });

  it('offers only the way forward at the start', () => assert.deepEqual(at(0), { back: false, next: true }));
  it('offers both ways in the middle', () => assert.deepEqual(at(500), { back: true, next: true }));
  it('offers only the way back at the end', () => assert.deepEqual(at(1000), { back: true, next: false }));
  it('offers nothing when everything fits', () => assert.deepEqual(at(0, 1000, 1000), { back: false, next: false }));
  it('ignores leftovers of a few pixels', () => assert.deepEqual(at(997), { back: true, next: false }));
});

describe('bindCarousel', () => {
  let window, track, back, next, moves;

  beforeEach(() => {
    ({ window } = new JSDOM('<div id="track"><i></i><i></i><i></i></div><button id="back"></button><button id="next"></button>'));
    [track, back, next] = ['track', 'back', 'next'].map((id) => window.document.getElementById(id));
    Object.defineProperties(track, { clientWidth: { value: 700, configurable: true }, scrollWidth: { value: 2000 } });
    [...track.children].forEach((card, index) => Object.defineProperty(card, 'offsetLeft', { value: index * 350 }));
    moves = [];
    track.scrollBy = (options) => moves.push(options);
    window.matchMedia = () => ({ matches: false });
    bindCarousel({ track, back, next });
  });

  it('hides the arrow that leads nowhere', () => {
    assert.deepEqual([back.hidden, next.hidden], [true, false]);
    track.scrollLeft = 1300;
    track.dispatchEvent(new window.Event('scroll'));
    assert.deepEqual([back.hidden, next.hidden], [false, true]);
  });

  it('moves two cards per tap, either way', () => {
    next.click();
    back.click();
    assert.deepEqual(moves, [{ left: 700, behavior: 'smooth' }, { left: -700, behavior: 'smooth' }]);
  });

  it('jumps without animation when the person prefers less motion', () => {
    window.matchMedia = () => ({ matches: true });
    next.click();
    assert.equal(moves[0].behavior, 'auto');
  });

  it('checks again when the window changes size', () => {
    Object.defineProperty(track, 'clientWidth', { value: 2000 });
    window.dispatchEvent(new window.Event('resize'));
    assert.equal(next.hidden, true);
  });
});
