import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { getBoard } from '../../www/games/parques/src/board.js';
import { assignColors, listTurnOrder, pickColor } from '../../www/games/parques/src/seat-colors.js';

const createSeat = (color) => ({ color });
const listColors = (seats) => seats.map(({ color }) => color);
const createTable = (count) => assignColors(Array.from({ length: 6 }, () => ({})), count).slice(0, count);
const listTurns = (seats) => listTurnOrder(seats).map((index) => seats[index].color);

describe('parques colours', () => {
  it('start with two players in opposite corners', () => {
    assert.deepEqual(listColors(createTable(2)), ['red', 'yellow']);
  });

  it('are taken from the table by their first owner, and two players never share one', () => {
    const table = createTable(6);
    const swapped = pickColor(table, 0, 'yellow');
    assert.deepEqual(listColors(swapped), ['yellow', 'green', 'blue', 'orange', 'purple', 'red']);
  });

  it('can be one that nobody has', () => {
    assert.deepEqual(listColors(pickColor(createTable(2), 1, 'green')), ['red', 'green']);
  });

  it('stay with their players when the number changes, as long as the board has them', () => {
    const [six, four] = [assignColors([createSeat('yellow'), createSeat('purple'), createSeat('blue'), {}, {}, {}], 5), assignColors([createSeat('yellow'), createSeat('purple'), createSeat('blue'), createSeat('orange')], 4)];
    assert.deepEqual(listColors(six).slice(0, 3), ['yellow', 'purple', 'blue']);
    assert.deepEqual([four[0].color, four[2].color], ['yellow', 'blue']);
  });

  it('are always different and on the board, whatever was there before', () => {
    const { armColors } = getBoard(6);
    for (let playerCount = 2; playerCount <= 6; playerCount += 1) {
      for (const first of armColors) {
        for (const second of armColors) {
          const colors = listColors(assignColors([createSeat(first), createSeat(second), createSeat(first), {}, createSeat('pink'), {}], playerCount).slice(0, playerCount));
          assert.equal(new Set(colors).size, playerCount);
          assert.ok(colors.every((color) => getBoard(playerCount).armColors.includes(color)));
        }
      }
    }
  });
});

describe('parques order of turns', () => {
  it('goes around the board from the colour of player 1', () => {
    const table = createTable(6);
    assert.deepEqual(listTurns(table), ['red', 'green', 'blue', 'orange', 'purple', 'yellow']);
    assert.deepEqual(listTurns(pickColor(table, 0, 'yellow')), ['yellow', 'red', 'green', 'blue', 'orange', 'purple']);
    assert.deepEqual(listTurns(pickColor(table, 0, 'blue')), ['blue', 'orange', 'purple', 'yellow', 'red', 'green']);
  });

  it('skips the corners nobody uses', () => {
    assert.deepEqual(listTurns([createSeat('yellow'), createSeat('green'), createSeat('red')]), ['yellow', 'red', 'green']);
  });
});
