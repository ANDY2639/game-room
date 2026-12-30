// Who is blown for capturing less than the roll allowed.
import { LEAP_VALUE } from './plays.js';
import { simulatePlay } from './pawns.js';

const isLeap = (play) => play.some(({ value }) => value === LEAP_VALUE);
const countShared = (items, others) => items.filter((item) => others.includes(item)).length;

// Returns the pawns that should have captured, each with the opponents it spared.
export function findBlownPawns(players, board, playerIndex, plays, made) {
  const listCaptors = (play) => simulatePlay(players, board, playerIndex, play).filter(({ captured }) => captured.length);
  const madeCaptors = listCaptors(made).map(({ pawn }) => pawn);
  const madePawns = made.map(({ pawn }) => pawn);
  // A double 1 is compared only with the plays of the number chosen, 2 or 21.
  const rivals = plays.filter((play) => isLeap(play) === isLeap(made))
    .map((play) => ({ captors: listCaptors(play), pawns: play.map(({ pawn }) => pawn) }));
  const mostCaptures = Math.max(0, ...rivals.map(({ captors }) => captors.length));
  if (mostCaptures <= madeCaptors.length) return [];

  const measureCloseness = ({ captors, pawns }) => [countShared(captors.map(({ pawn }) => pawn), madeCaptors), countShared(pawns, madePawns)];
  const [closest] = rivals.filter(({ captors }) => captors.length === mostCaptures).toSorted((a, b) => {
    const [first, second] = [measureCloseness(a), measureCloseness(b)];
    return second[0] - first[0] || second[1] - first[1];
  });
  return closest.captors
    .filter(({ pawn }) => !madeCaptors.includes(pawn))
    .map(({ pawn, captured }) => ({ pawn, spared: captured }));
}
