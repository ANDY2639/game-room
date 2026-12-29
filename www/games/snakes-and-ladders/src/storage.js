import { blankSeats } from './roster.js';
import { JUMPS } from './rules.js';
import { DEFAULT_SETTINGS } from './settings.js';

const TABLE_KEY = 'escaleras-serpientes';
const WINS_KEY = 'escaleras-serpientes-historico';

// Older versions saved matches without some of these.
const completeGame = (game) => ({
  jumps: JUMPS, traps: {}, level: 'normal', reshuffleEvery: 0, rounds: 0, ...game,
  players: game.players.map((player, index) => ({ seat: index, color: player.seat ?? index, ...player })),
});

// The browser can refuse to store anything: never let that stop the game.
export function createStorage(window) {
  const read = (key) => {
    try {
      return JSON.parse(window.localStorage.getItem(key));
    } catch {
      return null;
    }
  };
  const write = (key, value) => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // The game goes on, it only forgets.
    }
  };

  return {
    // The table: who sits at it, the settings and the match being played, if any.
    loadTable() {
      const saved = read(TABLE_KEY);
      if (!saved?.seats) return { seats: blankSeats(), count: 2, game: null, settings: { ...DEFAULT_SETTINGS } };
      return {
        seats: blankSeats().map((seat, index) => ({ ...seat, ...saved.seats[index] })),
        count: saved.count,
        game: saved.game ? completeGame(saved.game) : null,
        settings: { ...DEFAULT_SETTINGS, ...saved.settings, sixAgain: Boolean(saved.sixAgain) },
      };
    },
    // Repeating with a 6 is saved apart from the other settings, as it always was.
    saveTable({ seats, count, game, settings: { sixAgain, ...settings } }) {
      write(TABLE_KEY, { seats, count, game, settings, sixAgain });
    },
    loadWins: () => read(WINS_KEY) ?? [],
    saveWins: (wins) => write(WINS_KEY, wins),
  };
}
