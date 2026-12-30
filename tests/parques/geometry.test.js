import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { JSDOM } from 'jsdom';
import { getBoard, getTrackPosition, isExit, isSafeSquare, JAIL } from '../../www/games/parques/src/board.js';
import { getJailCenter } from '../../www/games/parques/src/board-shape.js';
import { drawBoard } from '../../www/games/parques/src/board-art.js';
import {
  describeJumps, getCenter, getPointOnJump, listJailPlaces, placePawns, traceJailBounces, traceLeap, traceReturn, traceSwap, traceWalk,
} from '../../www/games/parques/src/geometry.js';
import { createPlayers, setUp } from './table.js';

const measureDistance = (from, to) => Math.hypot(to.x - from.x, to.y - from.y);
const listProgress = (board) => Array.from({ length: board.starProgress + 1 }, (_, progress) => progress);
const isNear = (point, other) => measureDistance(point, other) < 0.1;

function assertApart(places) {
  places.forEach((place, index) => places.slice(index + 1).forEach((other) => {
    assert.ok(measureDistance(place, other) >= place.radius + other.radius - 0.001, 'two pawns cover each other');
  }));
}

// The middle of the corners of a drawn shape.
function findMiddle(path) {
  const corners = [...path.matchAll(/(-?[\d.]+) (-?[\d.]+)(?=[LAz])/g)].map(([, x, y]) => ({ x: Number(x), y: Number(y) }));
  const average = (axis) => corners.reduce((sum, corner) => sum + corner[axis], 0) / corners.length;
  return { x: average('x'), y: average('y') };
}

const findWords = (svg, word) => [...svg.querySelectorAll('text')].filter(({ textContent }) => textContent === word).map((text) => {
  const [, x, y] = text.getAttribute('transform').match(/translate\((\S+) (\S+)\)/);
  return { x: Number(x), y: Number(y) };
});

for (const playerCount of [4, 6]) {
  describe(`parques geometry, board for ${playerCount}`, () => {
    const board = getBoard(playerCount);
    const svg = JSDOM.fragment(drawBoard(playerCount));
    const drawn = [...svg.querySelectorAll('[data-square]')].map((square) => ({ position: Number(square.dataset.square), middle: findMiddle(square.getAttribute('d')) }));
    const findDrawnPosition = (point) => drawn.toSorted((a, b) => measureDistance(a.middle, point) - measureDistance(b.middle, point))[0].position;

    it('puts every pawn on the square the rules say, for every colour', () => {
      for (const color of board.armColors) {
        for (const progress of listProgress(board).slice(0, board.lastTrackProgress + 1)) {
          assert.equal(findDrawnPosition(getCenter(board, color, progress)), getTrackPosition(board, color, progress), `${color} ${progress}`);
        }
      }
    });

    it('has "Salida" and "Seguro" where the rules have the exits and the safe squares', () => {
      const listPositions = (word) => findWords(svg, word).map(findDrawnPosition).sort((a, b) => a - b);
      const positions = drawn.map(({ position }) => position);
      assert.deepEqual(listPositions('Salida'), positions.filter(isExit));
      assert.deepEqual(listPositions('Seguro'), positions.filter(isSafeSquare));
    });

    it('goes from each square to the next one beside it, down the lane of the colour and into the star', () => {
      for (const color of board.armColors) {
        const centers = listProgress(board).map((progress) => getCenter(board, color, progress));
        centers.slice(1).forEach((center, index) => {
          const distance = measureDistance(centers[index], center);
          assert.ok(distance > 20 && distance < 110, `${color} ${index} to ${index + 1}: ${distance}`);
        });
        assert.ok(isNear(centers.at(-1), { x: 0, y: 0 }));
      }
    });

    it('keeps the lanes of two colours apart', () => {
      const inLane = board.lastTrackProgress + 1;
      const centers = board.armColors.map((color) => getCenter(board, color, inLane));
      assert.equal(new Set(centers.map(({ x, y }) => `${Math.round(x)} ${Math.round(y)}`)).size, playerCount);
    });

    it('has a place in its own jail for up to four pawns of a colour', () => {
      for (const color of board.armColors) {
        for (const count of [1, 2, 3, 4]) {
          const places = listJailPlaces(board, color, count);
          assert.equal(places.length, count);
          assertApart(places);
          for (const place of places) {
            const nearest = board.armColors.toSorted((a, b) => measureDistance(getJailCenter(board, a), place) - measureDistance(getJailCenter(board, b), place))[0];
            assert.equal(nearest, color);
          }
        }
      }
    });

    it('never lets a pawn cover another one, however many share a square', () => {
      for (const progress of [0, 3, 7, 12]) {
        for (let pawnCount = 2; pawnCount <= 4; pawnCount += 1) {
          const position = getTrackPosition(board, board.armColors[0], progress);
          const match = setUp(createPlayers(playerCount).map(({ color }) => Array(pawnCount).fill(
            listProgress(board).find((candidate) => getTrackPosition(board, color, candidate) === position) ?? JAIL)));
          const places = placePawns(match.players).flat();
          assert.equal(places.length, playerCount * pawnCount);
          assertApart(places);
        }
      }
    });
  });
}

describe('parques pawns on the board', () => {
  const board = getBoard(4);

  it('puts a pawn alone in the middle of its square, at full size', () => {
    const [[pawn]] = placePawns(setUp([[5, JAIL], [30, JAIL]]).players);
    const { x, y } = getCenter(board, 'red', 5);
    assert.deepEqual(pawn, { x, y, radius: 14 });
  });

  it('puts two pawns side by side without making them smaller', () => {
    const [pawns] = placePawns(setUp([[25, 25], [JAIL, JAIL]]).players);
    assert.deepEqual(pawns.map(({ radius }) => radius), [14, 14]);
    assertApart(pawns);
  });

  it('makes them smaller when there are too many for the square', () => {
    const [pawns] = placePawns(setUp([[25, 25, 25, 25], [JAIL, JAIL, JAIL, JAIL]]).players);
    assert.ok(pawns[0].radius < 14);
    assert.equal(new Set(pawns.map(({ radius }) => radius)).size, 1);
  });

  it('makes room for pawns of different colours that share a square', () => {
    const [[red], [yellow]] = placePawns(setUp([[34, JAIL], [0, JAIL]]).players);
    assertApart([red, yellow]);
    assert.ok(measureDistance(red, yellow) < 40);
  });

  it('does not mix pawns of different colours that have moved the same', () => {
    const [[red], [yellow]] = placePawns(setUp([[66, JAIL], [66, JAIL]]).players);
    assert.ok(isNear(red, getCenter(board, 'red', 66)) && isNear(yellow, getCenter(board, 'yellow', 66)));
  });

  it('keeps the ones in jail in their jail', () => {
    const [red] = placePawns(setUp([[JAIL, 5, JAIL], [JAIL, JAIL, JAIL]]).players);
    assert.deepEqual([red[0], red[2]], listJailPlaces(board, 'red', 2));
  });
});

describe('parques jumps', () => {
  const board = getBoard(4);
  const listPoints = (jump) => Array.from({ length: 101 }, (_, index) => getPointOnJump(jump, index / 100));
  const assertChained = (jumps, start, end) => {
    assert.ok(isNear(jumps[0].start, start) && isNear(jumps.at(-1).end, end));
    jumps.slice(1).forEach((jump, index) => assert.ok(isNear(jumps[index].end, jump.start)));
  };

  it('hops on every square of a move, one by one', () => {
    const start = getCenter(board, 'blue', 9);
    const jumps = traceWalk(board, 'blue', start, [10, 11, 12]);
    assertChained(jumps, start, getCenter(board, 'blue', 12));
    assert.deepEqual(jumps.map(({ end }) => end), [10, 11, 12].map((progress) => getCenter(board, 'blue', progress)));
  });

  it('goes up and comes down in each hop', () => {
    const start = getCenter(board, 'red', 25);
    const [jump] = traceWalk(board, 'red', start, [26]);
    assert.deepEqual([getPointOnJump(jump, 0), getPointOnJump(jump, 1)], [start, getCenter(board, 'red', 26)]);
    assert.ok(getPointOnJump(jump, 0.5).y < (jump.start.y + jump.end.y) / 2);
  });

  it('leaps the 21 in a single jump that never leaves the board', () => {
    for (const playerCount of [4, 6]) {
      const table = getBoard(playerCount);
      for (const color of table.armColors) {
        for (const from of listProgress(table).slice(0, table.starProgress - 20)) {
          const [start, end] = [from, from + 21].map((progress) => getCenter(table, color, progress));
          const jump = traceLeap(start, end);
          assertChained([jump], start, end);
          const highest = Math.min(...listPoints(jump).map(({ y }) => y));
          assert.ok(highest >= Math.min(-340.1, start.y - 0.1, end.y - 0.1), `${color} ${from}: ${highest}`);
        }
      }
    }
  });

  it('goes back to the exit in one arc much lower than a leap', () => {
    const [start, end] = [getCenter(board, 'red', 60), getCenter(board, 'red', 0)];
    const jump = traceReturn(start, end);
    assertChained([jump], start, end);
    const measureTop = (arc) => Math.min(...listPoints(arc).map(({ y }) => y));
    const flat = [{ x: 0, y: 0 }, { x: 100, y: 0 }];
    assert.ok(measureTop(traceReturn(...flat)) > measureTop(traceLeap(...flat)) + 50);
  });

  it('swaps two pawns by different ways, so that they do not meet', () => {
    const [here, there] = [getCenter(board, 'red', 10), getCenter(board, 'red', 26)];
    const [going, coming] = traceSwap(here, there);
    assertChained([going], here, there);
    assertChained([coming], there, here);
    assert.ok(measureDistance(getPointOnJump(going, 0.5), getPointOnJump(coming, 0.5)) > 60);
  });

  it('bounces three times on the way to jail, each time shorter', () => {
    const start = getCenter(board, 'red', 60);
    const [place] = listJailPlaces(board, 'red', 1);
    const jumps = traceJailBounces(start, place);
    assert.equal(jumps.length, 3);
    assertChained(jumps, start, place);
    const lengths = jumps.map((jump) => measureDistance(jump.start, jump.end));
    assert.ok(lengths[0] > lengths[1] && lengths[1] > lengths[2]);
  });

  it('describes the jumps as one path that an SVG can draw', () => {
    const jumps = traceJailBounces({ x: 0, y: 0 }, { x: 100, y: 0 });
    assert.equal(describeJumps(jumps), 'M0 0Q22.5 -68 45 0Q62.5 -68 80 0Q90 -68 100 0');
  });
});
