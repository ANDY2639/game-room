// What the setup screen chooses, and the match it asks for.
import { MAX_PLAYERS, MIN_PLAYERS } from './match.js';
import { assignColors, sortByTurn } from './seat-colors.js';
import { describeTurn } from './wording.js';

// The seats are in the order in which the players joined. The colours give the order of the turns.
const createSeats = (seatCount) => Array.from({ length: seatCount }, () => ({ name: '', isMachine: false }));

export const createSettings = () => ({
  seats: createSeats(MAX_PLAYERS),
  playerCount: MIN_PLAYERS, pawnCount: 4, hasSoplo: true, hasEffects: true, disabledEffects: [],
  hasSound: true, hasVibration: true, look: 'system',
});

// In the order of their turns.
const listPlaying = ({ seats, playerCount }) => sortByTurn(assignColors(seats, playerCount).slice(0, playerCount));

export function createMatchSettings({ seats, playerCount, pawnCount, hasSoplo, hasEffects, disabledEffects }) {
  const players = listPlaying({ seats, playerCount }).map(({ name, isMachine, color }, index) => (
    { color, name: name.trim() || describeTurn(index), isMachine }));
  return { players, pawnCount, hasSoplo, hasEffects, disabledEffects };
}

// The seats and the count once the players of some colours leave: the rest move up, and blank seats fill the end.
export function removeSeats({ seats, playerCount }, leavingColors) {
  if (!leavingColors.length) return { seats, playerCount };
  const staying = listPlaying({ seats, playerCount }).filter(({ color }) => !leavingColors.includes(color));
  return {
    seats: [...staying, ...seats.slice(playerCount), ...createSeats(leavingColors.length)],
    playerCount: playerCount - leavingColors.length,
  };
}

// Settings saved before the colours could be chosen take the ones of the match saved with them.
export function adoptColors(settings, players) {
  if (settings.seats.some(({ color }) => color)) return settings;
  return { ...settings, seats: settings.seats.map((seat, index) => (players[index] ? { ...seat, color: players[index].color } : seat)) };
}
