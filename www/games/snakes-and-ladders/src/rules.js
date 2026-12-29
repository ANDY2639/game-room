export const GOAL = 100;
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 6;

const PALETTE = {
  Rojo: '#d11f3a', Azul: '#2563eb', Morado: '#8b35c9', Verde: '#0a7d62', Naranja: '#e06a00',
  Negro: '#26262e', Rosado: '#e0449a', Celeste: '#0e8fb3', Café: '#7a4a21', Gris: '#6b7280',
};
export const COLORS = Object.values(PALETTE);
export const COLOR_NAMES = Object.keys(PALETTE);
export const colorOf = (player) => COLORS[player.color];

// The board of the cover, and of the matches saved before every match had its own.
export const JUMPS = {
  4: 25, 13: 46, 33: 49, 42: 63, 50: 69, 62: 81, 74: 92,
  27: 5, 40: 3, 43: 18, 54: 31, 66: 45, 76: 58, 89: 53, 99: 41,
};

// What does harm; everything else hidden on the board helps.
export const DEBUFFS = ['back', 'sleep', 'reset'];

export function cellAt(cell) {
  const row = Math.floor((cell - 1) / 10);
  const offset = (cell - 1) % 10;
  return { col: row % 2 ? 9 - offset : offset, row };
}

export function createGame(players, { sixAgain = true, jumps = JUMPS, traps = {}, level = 'normal', reshuffleEvery = 0 } = {}) {
  if (players.length < MIN_PLAYERS || players.length > MAX_PLAYERS) {
    throw new RangeError(`The game is for ${MIN_PLAYERS} to ${MAX_PLAYERS} players`);
  }
  return {
    players: players.map((player) => ({ ...player, pos: 0, asleep: false, shield: false })),
    turn: 0, rounds: 0, winner: null, sixAgain, jumps, traps, level, reshuffleEvery,
  };
}

export function walk(from, die) {
  return Array.from({ length: die }, (_, index) => {
    const cell = from + index + 1;
    return cell > GOAL ? 2 * GOAL - cell : cell;
  });
}

function jumpFrom(from, jumps) {
  const to = jumps[from];
  return to ? { from, to, kind: to > from ? 'ladder' : 'snake' } : null;
}

// Moves on to the next player; whoever is asleep wakes up, but loses that turn.
function passTurn(players, turn) {
  const awake = [...players];
  const skipped = [];
  let next = turn;
  let laps = 0;
  for (;;) {
    next = (next + 1) % players.length;
    if (next === 0) laps += 1;
    if (!awake[next].asleep) return { players: awake, turn: next, laps, skipped };
    awake[next] = { ...awake[next], asleep: false };
    skipped.push(next);
  }
}

// Where the throw takes the player, and what they find there.
function resolveLanding({ traps, jumps }, player, landing) {
  const trap = traps[landing] ? { cell: landing, ...traps[landing] } : null;
  // The bubble takes the blow of the debuff and is lost.
  const blocked = Boolean(player.shield && DEBUFFS.includes(trap?.type));
  const reached = trap && !blocked ? trap.to : landing;
  const jump = jumpFrom(reached, jumps);
  return {
    trap, blocked, jump,
    pos: jump ? jump.to : reached,
    shield: trap?.type === 'bubble' || Boolean(player.shield && !blocked),
    sleeps: trap?.type === 'sleep' && !blocked,
  };
}

export function playTurn(game, die) {
  if (game.winner !== null) throw new Error('The match is already over');
  if (!Number.isInteger(die) || die < 1 || die > 6) throw new RangeError('The die goes from 1 to 6');
  const player = game.players[game.turn];
  const steps = walk(player.pos, die);
  const landing = steps.at(-1);
  const { trap, blocked, jump, pos, shield, sleeps } = resolveLanding(game, player, landing);
  const { [landing]: used, ...traps } = game.traps;
  const won = pos === GOAL;
  const isSix = game.sixAgain && die === 6;
  const again = !won && isSix && !sleeps;
  const moved = game.players.with(game.turn, { ...player, pos, shield, asleep: sleeps && !isSix });
  const next = won || again ? { players: moved, turn: game.turn, laps: 0, skipped: [] } : passTurn(moved, game.turn);
  const rounds = game.rounds + next.laps;
  const every = game.reshuffleEvery;
  return {
    steps, jump, trap, blocked, again,
    skipped: next.skipped,
    reshuffle: every > 0 && Math.floor(rounds / every) > Math.floor(game.rounds / every),
    game: { ...game, traps, players: next.players, turn: next.turn, rounds, winner: won ? game.turn : null },
  };
}

export const hasStarted = ({ players }) => players.some(({ pos }) => pos > 0);

export function turnCall(game, again = false) {
  const { name } = game.players[game.turn];
  const isOpening = game.turn === 0 && !hasStarted(game);
  return { label: again ? 'Sacó 6 y repite' : isOpening ? 'Empieza' : 'Sigue', name };
}

// Indexes of the players, from the furthest ahead to the furthest behind.
export function standings(players) {
  return players.map((_, index) => index).sort((a, b) => players[b].pos - players[a].pos || a - b);
}
