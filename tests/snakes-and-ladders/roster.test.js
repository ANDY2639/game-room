import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { blankSeats, clearNames, pickColor, playersForRematch, playersFromSeats, removeSeat, seatsAfterGame, toggleLeaving } from '../../www/games/snakes-and-ladders/src/roster.js';
import { COLORS } from '../../www/games/snakes-and-ladders/src/rules.js';

const distinctColors = (seats) => new Set(seats.map((seat) => seat.color)).size;
const names = (players) => players.map((p) => p.name);
const three = [{ name: 'Ana', cpu: false, seat: 0, color: 7, pos: 40 }, { name: 'Luis', cpu: false, seat: 1, color: 1, pos: 100 }, { name: 'Sol', cpu: true, seat: 2, color: 4, pos: 12, asleep: true }];

describe('roster', () => {
  it('has six blank seats the first time, each with its colour', () => {
    assert.equal(blankSeats().length, 6);
    assert.ok(blankSeats().every((seat) => seat.name === '' && !seat.cpu));
    assert.equal(distinctColors(blankSeats()), 6);
  });

  it('calls whoever writes no name "Jugador N"', () => {
    const seats = blankSeats();
    seats[1].name = '  Sol ';
    assert.deepEqual(names(playersFromSeats(seats, 3)), ['Jugador 1', 'Sol', 'Jugador 3']);
  });

  it('leaves whoever was taken out of the rematch, and keeps the name and colour of the others', () => {
    const next = playersForRematch(toggleLeaving(three, 1));
    assert.deepEqual(next, [{ name: 'Ana', cpu: false, seat: 0, color: 7 }, { name: 'Sol', cpu: true, seat: 2, color: 4 }]);
  });

  it('brings them back to the rematch with a second tap', () => {
    assert.deepEqual(names(playersForRematch(toggleLeaving(toggleLeaving(three, 1), 1))), ['Ana', 'Luis', 'Sol']);
  });

  it('never leaves fewer than two', () => {
    const twice = toggleLeaving(toggleLeaving(three, 1), 0);
    assert.deepEqual(names(playersForRematch(twice)), ['Ana', 'Sol']);
  });

  it('moves the others up when a seat is removed, with a blank one at the end', () => {
    const seats = blankSeats();
    ['Ana', 'Luis', 'Sol'].forEach((name, i) => { seats[i].name = name; });
    assert.deepEqual(names(removeSeat(seats, 1)), ['Ana', 'Sol', '', '', '', '']);
    assert.equal(seats[1].name, 'Luis', 'the original list is untouched');
  });

  it('changes only that pawn when the chosen colour is free', () => {
    const seats = pickColor(blankSeats(), 0, COLORS.length - 1);
    assert.equal(seats[0].color, COLORS.length - 1);
    assert.deepEqual(seats.slice(1), blankSeats().slice(1));
  });

  it('swaps the colours when the chosen one belongs to someone else', () => {
    const seats = pickColor(blankSeats(), 0, 3);
    assert.deepEqual([seats[0].color, seats[3].color], [3, 0]);
    assert.equal(distinctColors(seats), 6);
  });

  it('keeps the colour with its person when another is removed, and never repeats one', () => {
    const seats = pickColor(blankSeats(), 2, 8), left = removeSeat(seats, 1);
    assert.equal(left[1].color, 8);
    assert.equal(distinctColors(left), 6);
  });

  it('takes each player into the match with the colour they chose', () => {
    assert.deepEqual(playersFromSeats(pickColor(blankSeats(), 1, 9), 2).map((p) => p.color), [0, 9]);
  });

  it('does not touch the colours when the names are cleared', () => {
    const seats = pickColor(blankSeats(), 0, 5);
    seats[0].name = 'Ana';
    assert.equal(clearNames(seats)[0].name, '');
    assert.equal(clearNames(seats)[0].color, 5);
  });

  it('keeps the same people back at the setup, without whoever left', () => {
    const seats = pickColor(blankSeats(), 2, 7);
    ['Ana', 'Luis', 'Sol'].forEach((name, i) => { seats[i].name = name; });
    const players = toggleLeaving(playersFromSeats(seats, 3), 1);
    const next = seatsAfterGame(seats, players);
    assert.equal(next.count, 2);
    assert.deepEqual(names(next.seats), ['Ana', 'Sol', '', '', '', '']);
    assert.equal(next.seats[1].color, 7);
    assert.equal(distinctColors(next.seats), 6);
  });
});
