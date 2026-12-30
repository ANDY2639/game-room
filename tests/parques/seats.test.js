import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { getJailCenter } from '../../www/games/parques/src/board-shape.js';
import { getBoard } from '../../www/games/parques/src/board.js';
import { getDefaultColors } from '../../www/games/parques/src/seat-colors.js';
import { findSeat } from '../../www/games/parques/src/seats.js';

const describeSide = ({ x, y }) => [y < -100 && 'top', y > 100 && 'bottom', x < -100 && 'left', x > 100 && 'right'].filter(Boolean).join('-');

describe('parques seats', () => {
  it('put each player beside their own jail, whatever the number of players', () => {
    for (const playerCount of [2, 3, 4, 5, 6]) {
      const board = getBoard(playerCount);
      for (const color of getDefaultColors(playerCount)) {
        assert.equal(findSeat(playerCount, color), describeSide(getJailCenter(board, color)), `${playerCount} ${color}`);
      }
    }
  });
});
