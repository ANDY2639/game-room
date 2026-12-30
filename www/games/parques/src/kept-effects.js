// The buffs and debuffs that stay with a pawn or its player until they are spent.
import { DEBUFFS } from './effects.js';
import { updatePawn } from './pawns.js';

const PAWN_CHANGES = { shield: { hasShield: true }, freeze: { freeze: 'next-turn' } };
const PLAYER_CHANGES = { sleep: { isAsleep: true }, 'golden-dice': { nextDice: 'golden' }, 'bad-dice': { nextDice: 'bad' } };

export const isStoppedByShield = (players, { player, pawn }, type) => DEBUFFS.includes(type) && players[player].pawns[pawn].hasShield;

export const updatePlayer = (players, index, changes) => players.with(index, { ...players[index], ...changes });

// The players once a pawn has found something. The ones that act at once change nothing here.
export function keepEffect(players, mover, type) {
  if (isStoppedByShield(players, mover, type)) return players;
  if (type in PAWN_CHANGES) return updatePawn(players, mover.player, mover.pawn, PAWN_CHANGES[type]);
  return type in PLAYER_CHANGES ? updatePlayer(players, mover.player, PLAYER_CHANGES[type]) : players;
}

// A pawn is frozen during the next turn that its player really plays. Returns the pawns that thaw as this one ends.
export function passFreeze(players, player) {
  const thawed = players[player].pawns.flatMap(({ freeze }, pawn) => (freeze === 'this-turn' ? [pawn] : []));
  const pawns = players[player].pawns.map((pawn) => (pawn.freeze ? { ...pawn, freeze: pawn.freeze === 'next-turn' ? 'this-turn' : null } : pawn));
  return { players: updatePlayer(players, player, { pawns }), thawed };
}
