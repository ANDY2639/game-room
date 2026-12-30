import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { JSDOM } from 'jsdom';
import { getBoard, isExit, isSafeSquare } from '../../www/games/parques/src/board.js';
import { getDefaultColors } from '../../www/games/parques/src/seat-colors.js';
import { drawBoard, drawBoardPreview } from '../../www/games/parques/src/board-art.js';
import { drawPawnIcon } from '../../www/games/parques/src/pawn-art.js';

const parse = (markup) => JSDOM.fragment(markup).firstElementChild;
const listPawnColors = (svg) => [...svg.querySelectorAll('[data-pawn]')].map(({ dataset }) => dataset.pawn);
const countWords = (svg, word) => [...svg.querySelectorAll('text')].filter(({ textContent }) => textContent === word).length;

describe('parques board preview', () => {
  it('shows the board for four, with the pawns of whoever plays in their jails', () => {
    const preview = parse(drawBoardPreview(getDefaultColors(2), 3));
    assert.equal(preview.getAttribute('aria-label'), 'Tablero para cuatro');
    assert.deepEqual(listPawnColors(preview), ['red', 'red', 'red', 'yellow', 'yellow', 'yellow']);
    assert.equal(preview.querySelectorAll('[data-jail]').length, 4);
  });

  it('changes to the board for six from five players on', () => {
    assert.equal(parse(drawBoardPreview(getDefaultColors(4), 4)).getAttribute('aria-label'), 'Tablero para cuatro');
    const preview = parse(drawBoardPreview(getDefaultColors(5), 2));
    assert.equal(preview.getAttribute('aria-label'), 'Tablero para seis');
    assert.equal(preview.querySelectorAll('[data-jail]').length, 6);
    assert.equal(listPawnColors(preview).length, 10);
  });

  it('has no words: they would be too small to read', () => {
    assert.equal(parse(drawBoardPreview(getDefaultColors(6), 4)).querySelector('text'), null);
  });

  it('can be on the same page as the board of the match', () => {
    const [preview, board] = [drawBoardPreview(getDefaultColors(4), 4), drawBoard(4)].map((markup) => parse(markup).querySelector('clipPath').id);
    assert.notEqual(preview, board);
  });
});

describe('parques pawn icon', () => {
  it('is a pawn of the colour asked for, decorative for a screen reader', () => {
    const icon = parse(drawPawnIcon('purple'));
    assert.equal(icon.getAttribute('aria-hidden'), 'true');
    assert.deepEqual(listPawnColors(icon), ['purple']);
  });
});

for (const [playerCount, name] of [[4, 'four'], [6, 'six']]) {
  describe(`parques board for ${name}`, () => {
    const board = getBoard(playerCount);
    const svg = parse(drawBoard(playerCount));
    const positions = Array.from({ length: board.trackLength }, (_, position) => position);

    it('says what it is', () => {
      assert.match(svg.getAttribute('aria-label'), playerCount === 4 ? /^Tablero de parqués para cuatro/ : /^Tablero de parqués para seis/);
    });

    it('draws every square of the track once, and seven squares in each lane', () => {
      assert.deepEqual([...svg.querySelectorAll('[data-square]')].map(({ dataset }) => Number(dataset.square)), positions);
      for (const color of board.armColors) assert.equal(svg.querySelectorAll(`[data-lane="${color}"]`).length, 7);
    });

    it('writes "Salida" on each exit and "Seguro" on each safe square', () => {
      assert.equal(countWords(svg, 'Salida'), positions.filter(isExit).length);
      assert.equal(countWords(svg, 'Seguro'), positions.filter(isSafeSquare).length);
    });

    it('has two arrows and a jail for each colour, and one star', () => {
      assert.equal(svg.querySelectorAll('[data-arrow]').length, 2 * playerCount);
      assert.deepEqual([...svg.querySelectorAll('[data-jail]')].map(({ dataset }) => dataset.jail), board.armColors);
      assert.equal(svg.querySelectorAll('[data-star]').length, 1);
    });

    it('has no pawns: they are drawn apart', () => {
      assert.deepEqual(listPawnColors(svg), []);
    });
  });
}
