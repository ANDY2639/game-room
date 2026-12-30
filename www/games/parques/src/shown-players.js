// The players as the screen shows them while a turn is told: the rules already know how it ends.
import { JAIL } from './board.js';
import { keepEffect, updatePlayer } from './kept-effects.js';
import { sendToJail, swapPawns, updatePawn } from './pawns.js';

const jailPawn = (players, { player, pawn }) => sendToJail(players, player, pawn);

const CHANGES = {
  'jail-exit': (players, { player, pawns }) => pawns.reduce((current, pawn) => updatePawn(current, player, pawn, { progress: JAIL + 1 }), players),
  move: (players, { player, pawn, steps }) => (steps.length ? updatePawn(players, player, pawn, { progress: steps.at(-1) }) : players),
  capture: (players, { captured }) => captured.reduce(jailPawn, players),
  jailed: jailPawn,
  soplo: jailPawn,
  swap: swapPawns,
  found: (players, { player, pawn, effect }) => keepEffect(players, { player, pawn }, effect.type),
  'shield-used': (players, { player, pawn }) => updatePawn(players, player, pawn, { hasShield: false }),
  thaw: (players, { player, pawn }) => updatePawn(players, player, pawn, { freeze: null }),
  'dice-spent': (players, { player }) => updatePlayer(players, player, { nextDice: null }),
  'turn-skipped': (players, { player }) => updatePlayer(players, player, { isAsleep: false }),
};

// The players after an event. Most events change no pawn.
export const showEvent = (players, event) => CHANGES[event.type]?.(players, event) ?? players;
