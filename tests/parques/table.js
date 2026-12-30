// Sets up a match with the pawns wherever a test needs them.
import { createMatch } from '../../www/games/parques/src/match.js';
import { getDefaultColors } from '../../www/games/parques/src/seat-colors.js';
import { playMove, startRoll } from '../../www/games/parques/src/turn.js';

// The progress of the star on the board for four.
export const STAR = 71;
// A second player far from everything.
export const AWAY = [40, 41];

export function createPlayers(count, extra = {}) {
  return getDefaultColors(count).map((color, index) => ({ color, name: `P${index}`, isMachine: false, ...extra }));
}

export function setUp(progressByPlayer, overrides = {}) {
  const settings = { players: createPlayers(progressByPlayer.length), pawnCount: progressByPlayer[0].length, hasSoplo: false, hasEffects: false, disabledEffects: [] };
  const match = createMatch(settings, () => 0.5);
  const players = match.players.map((player, index) => ({
    ...player, pawns: progressByPlayer[index].map((progress) => ({ progress, hasShield: false })),
  }));
  return { ...match, players, ...overrides };
}

export function giveShield(match, playerIndex, pawn) {
  const player = match.players[playerIndex];
  const pawns = player.pawns.with(pawn, { ...player.pawns[pawn], hasShield: true });
  return { ...match, players: match.players.with(playerIndex, { ...player, pawns }) };
}

// Rolls the dice and plays the moves, given as [pawn, value], gathering everything there is to show.
export function play(match, dice, ...moves) {
  return moves.reduce(({ match: current, events }, [pawn, value]) => {
    const next = playMove(current, { pawn, value });
    return { match: next.match, events: [...events, ...next.events] };
  }, startRoll(match, dice));
}

export const readProgress = (match, playerIndex) => match.players[playerIndex].pawns.map(({ progress }) => progress);
export const listEvents = (events, type) => events.filter((event) => event.type === type);

// The yellow progress that shares the square of a red progress, on the board for four.
export const findYellowProgress = (redProgress) => (redProgress + 34) % 68;

export const createRandom = (seed) => () => (seed = (seed * 48271) % 2147483647) / 2147483647;
