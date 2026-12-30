// A turn: a roll is started, then played move by move. Every step returns the new match and,
// in the order they happen, the events the screen has to show.
import { getBoard, getTrackPosition, isOnBoard, JAIL } from './board.js';
import { MOVE_DIRECTIONS } from './effects.js';
import { isStoppedByShield, keepEffect, passFreeze, updatePlayer } from './kept-effects.js';
import { countDice, findSpecialDice, isDie, JAIL_TRIES } from './match.js';
import { captureOn, placePawn, sendToJail, swapPawns, updatePawn } from './pawns.js';
import { LEAP_VALUE, listHalfPlays, listNextMoves, listPlays } from './plays.js';
import { findBlownPawns } from './soplo.js';
import { findSwap } from './swap.js';


function describeCaptures(player, pawn, { captured, shielded }) {
  const stopped = shielded.map((opponent) => ({ type: 'shield-used', ...opponent, against: 'capture' }));
  return captured.length ? [...stopped, { type: 'capture', player, pawn, captured }] : stopped;
}

function passTurn(match, events) {
  let { players, thawed } = passFreeze(match.players, match.turn);
  let turn = match.turn;
  const thaws = thawed.map((pawn) => ({ type: 'thaw', player: match.turn, pawn }));
  const skipped = [];
  for (;;) {
    turn = (turn + 1) % players.length;
    if (!players[turn].isAsleep) break;
    players = updatePlayer(players, turn, { isAsleep: false });
    skipped.push({ type: 'turn-skipped', player: turn });
  }
  return {
    match: { ...match, players, turn, jailTries: 0, roll: null, lastDice: null },
    events: [...events, ...thaws, ...skipped, { type: 'next-turn', player: turn }],
  };
}

function blowPawns(match, events) {
  const board = getBoard(match.players.length);
  const { start, plays, made } = match.roll;
  let players = match.players;
  const blows = [];
  for (const { pawn, spared } of findBlownPawns(start, board, match.turn, plays, made)) {
    // Whatever it found may have sent it to jail already.
    if (!isOnBoard(board, players[match.turn].pawns[pawn].progress)) continue;
    players = sendToJail(players, match.turn, pawn);
    blows.push({ type: 'soplo', player: match.turn, pawn, spared });
  }
  return { match: { ...match, players }, events: [...events, ...blows] };
}

function finishRoll(match, events) {
  const judged = match.hasSoplo ? blowPawns(match, events) : { match, events };
  const reasons = [...new Set(match.roll.reasons)];
  if (!reasons.length) return passTurn(judged.match, judged.events);
  return {
    match: { ...judged.match, jailTries: 0, roll: null },
    events: [...judged.events, { type: 'extra-roll', player: match.turn, reasons }],
  };
}

function failJailTry(match) {
  const jailTries = match.jailTries + 1;
  const events = [{ type: 'jail-try', player: match.turn, triesLeft: JAIL_TRIES - jailTries }];
  return jailTries < JAIL_TRIES ? { match: { ...match, jailTries }, events } : passTurn(match, events);
}

// A double brings every jailed pawn out, and whoever is on the exit goes to jail.
function leaveJail(match, jailed) {
  const board = getBoard(match.players.length);
  const { turn } = match;
  const players = jailed.reduce((current, pawn) => updatePawn(current, turn, pawn, { progress: 0 }), match.players);
  const result = captureOn(players, board, turn, getTrackPosition(board, players[turn].color, 0));
  return {
    players: result.players,
    reasons: result.captured.length ? ['capture'] : [],
    events: [{ type: 'jail-exit', player: turn, pawns: jailed }, ...describeCaptures(turn, jailed[0], result)],
  };
}

function validateRoll(match, dice) {
  if (match.winner !== null) throw new Error('The match is already over');
  if (match.roll) throw new Error('The last roll has not been played yet');
  if (dice.length !== countDice(match) || !dice.every(isDie)) throw new RangeError(`Roll ${countDice(match)} dice from 1 to 6`);
}

function playThrow(match, dice) {
  const board = getBoard(match.players.length);
  const { pawns } = match.players[match.turn];
  const jailed = pawns.flatMap(({ progress }, pawn) => (progress === JAIL ? [pawn] : []));
  const isDouble = dice.length === 2 && dice[0] === dice[1];
  const isLocked = jailed.length > 0 && pawns.every(({ progress }) => !isOnBoard(board, progress));
  if (isLocked && !isDouble) return failJailTry(match);

  const exit = isDouble && jailed.length ? leaveJail(match, jailed) : null;
  const players = exit ? exit.players : match.players;
  const listRollPlays = () => {
    if (!exit) return listPlays(board, pawns, dice);
    return jailed.length === 1 ? listHalfPlays(board, players[match.turn].pawns, dice[0], jailed[0]) : [];
  };
  const reasons = [...(isDouble ? ['double'] : []), ...(exit?.reasons ?? [])];
  const rolled = { ...match, players, roll: { dice, start: players, plays: listRollPlays(), made: [], reasons } };
  const events = exit?.events ?? [];
  if (rolled.roll.plays.length) return { match: rolled, events };
  // Bringing two or more pawns out uses the whole double: there was never anything to move.
  const isWasted = !exit || jailed.length === 1;
  return finishRoll(rolled, isWasted ? [...events, { type: 'no-move', player: match.turn }] : events);
}

// Golden and bad dice are spent by whatever roll they are used for.
export function startRoll(match, dice) {
  validateRoll(match, dice);
  const specialDice = findSpecialDice(match);
  const players = specialDice ? updatePlayer(match.players, match.turn, { nextDice: null }) : match.players;
  const spent = specialDice ? [{ type: 'dice-spent', player: match.turn, dice: specialDice }] : [];
  const { match: thrown, events } = playThrow({ ...match, players, lastDice: dice }, dice);
  return { match: thrown, events: [...spent, ...events] };
}

function walk(from, to) {
  const direction = Math.sign(to - from);
  return Array.from({ length: Math.abs(to - from) }, (_, index) => from + direction * (index + 1));
}

// Takes the pawn to a square and reports what that does to the others.
function advance(state, { player, pawn }, to, movement) {
  const result = placePawn(state.players, state.board, player, pawn, to);
  return {
    ...state,
    players: result.players,
    reasons: result.captured.length ? [...state.reasons, 'capture'] : state.reasons,
    events: [...state.events, { type: 'move', player, pawn, ...movement }, ...describeCaptures(player, pawn, result)],
  };
}

function moveSomeSquares(state, mover, { type, distance }) {
  const { progress } = state.players[mover.player].pawns[mover.pawn];
  // A mine stops at the pawn's own exit.
  const to = Math.max(0, progress + MOVE_DIRECTIONS[type] * distance);
  return advance(state, mover, to, { cause: type, steps: walk(progress, to) });
}

function swapPlaces(state, mover) {
  const swap = findSwap(state.players, state.board, mover);
  if (!swap) return state;
  return { ...state, players: swapPawns(state.players, { ...mover, ...swap }), events: [...state.events, { type: 'swap', ...mover, ...swap }] };
}

const goTo = (state, mover, to, cause) => advance(state, mover, to, { cause, steps: [to] });

// What the ones that act at once do.
const EFFECT_ACTIONS = {
  booster: moveSomeSquares,
  mine: moveSomeSquares,
  'extra-roll': (state) => ({ ...state, reasons: [...state.reasons, 'extra-roll'] }),
  swap: swapPlaces,
  rocket: (state, mover) => goTo(state, mover, state.board.lastTrackProgress, 'rocket'),
  exit: (state, mover) => goTo(state, mover, 0, 'exit'),
  jail: (state, mover) => ({
    ...state, players: sendToJail(state.players, mover.player, mover.pawn), events: [...state.events, { type: 'jailed', ...mover }],
  }),
};

function applyEffect(state, mover, effect) {
  const { type } = effect;
  const found = { ...state, players: keepEffect(state.players, mover, type), events: [...state.events, { type: 'found', ...mover, effect }] };
  if (isStoppedByShield(state.players, mover, type)) {
    return {
      ...found,
      players: updatePawn(found.players, mover.player, mover.pawn, { hasShield: false }),
      events: [...found.events, { type: 'shield-used', ...mover, against: type }],
    };
  }
  return EFFECT_ACTIONS[type]?.(found, mover, effect) ?? found;
}

// Lands the pawn, and uses up whatever was hidden there.
function movePawn(match, { pawn, value }) {
  const board = getBoard(match.players.length);
  const mover = { player: match.turn, pawn };
  const { color, pawns } = match.players[match.turn];
  const from = pawns[pawn].progress;
  const to = from + value;
  const isLeap = value === LEAP_VALUE;
  const state = { board, players: match.players, reasons: match.roll.reasons, events: [] };
  const landed = advance(state, mover, to, { value, isLeap, steps: isLeap ? [to] : walk(from, to) });
  if (to === board.starProgress) {
    return { ...landed, effects: match.effects, reasons: [...landed.reasons, 'star'], events: [...landed.events, { type: 'star', ...mover }] };
  }
  const position = getTrackPosition(board, color, to);
  const { [position]: effect, ...effects } = match.effects;
  return { ...(effect ? applyEffect(landed, mover, effect) : landed), effects };
}

const listMoves = ({ roll }) => (roll ? listNextMoves(roll.plays, roll.made) : []);

export function playMove(match, move) {
  const chosen = listMoves(match).find(({ pawn, value }) => pawn === move.pawn && value === move.value);
  if (!chosen) throw new RangeError('That pawn cannot be moved that far now');
  const { players, effects, reasons, events } = movePawn(match, chosen);
  const roll = { ...match.roll, made: [...match.roll.made, chosen], reasons };
  const moved = { ...match, players, effects, roll };
  const { starProgress } = getBoard(players.length);
  if (players[match.turn].pawns.every(({ progress }) => progress === starProgress)) {
    return { match: { ...moved, roll: null, winner: match.turn }, events: [...events, { type: 'win', player: match.turn }] };
  }
  return listMoves(moved).length ? { match: moved, events } : finishRoll(moved, events);
}

// The pawns that can move now, each with its numbers. It says nothing about what a move would do.
export function listMovablePawns(match) {
  const moves = listMoves(match);
  return [...new Set(moves.map(({ pawn }) => pawn))].sort((a, b) => a - b).map((pawn) => ({
    pawn,
    values: moves.filter((move) => move.pawn === pawn).map(({ value }) => value).sort((a, b) => a - b),
  }));
}

// The only move there is, which the game makes by itself, or null when there is something to choose.
export function findAutomaticMove(match) {
  const moves = listMoves(match);
  return moves.length === 1 ? moves[0] : null;
}
