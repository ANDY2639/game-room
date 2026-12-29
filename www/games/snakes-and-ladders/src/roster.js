import { COLORS, MAX_PLAYERS, MIN_PLAYERS } from './rules.js';

// Every seat has its colour, an index of COLORS, and no two are ever the same.
const blankSeat = (color) => ({ name: '', cpu: false, color });

export const blankSeats = () => Array.from({ length: MAX_PLAYERS }, (_, color) => blankSeat(color));
export const clearNames = (seats) => seats.map(({ color }) => blankSeat(color));

function fillSeats(seats) {
  const freeColors = COLORS.map((_, color) => color).filter((color) => !seats.some((seat) => seat.color === color));
  return [...seats, ...freeColors.map(blankSeat)].slice(0, MAX_PLAYERS);
}

// Takes a seat away: the ones below move up with their colour, and a blank one fills the end.
export const removeSeat = (seats, index) => fillSeats(seats.toSpliced(index, 1));

// If the colour already belongs to someone else, the two swap.
export function pickColor(seats, index, color) {
  const previous = seats[index].color;
  return seats.map((seat, position) => {
    if (position === index) return { ...seat, color };
    return seat.color === color ? { ...seat, color: previous } : seat;
  });
}

// seat is the place at the table: it gives the number on the pawn.
export const playersFromSeats = (seats, count) => seats.slice(0, count)
  .map(({ name, cpu, color }, seat) => ({ name: name.trim() || `Jugador ${seat + 1}`, cpu, seat, color }));

const stayingPlayers = (players) => players.filter((player) => !player.leaving);

export const canLeave = (players) => stayingPlayers(players).length > MIN_PLAYERS;

export function toggleLeaving(players, index) {
  const player = players[index];
  if (!player.leaving && !canLeave(players)) return players;
  return players.with(index, { ...player, leaving: !player.leaving });
}

export const playersForRematch = (players) => stayingPlayers(players)
  .map(({ name, cpu, seat, color }) => ({ name, cpu, seat, color }));

// The next match keeps the same seats, without whoever left.
export function seatsAfterGame(seats, players) {
  const kept = stayingPlayers(players).map(({ seat }) => seats[seat]);
  return { seats: fillSeats(kept), count: kept.length };
}
