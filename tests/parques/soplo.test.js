import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { JAIL } from '../../www/games/parques/src/board.js';
import { startRoll } from '../../www/games/parques/src/turn.js';
import { findYellowProgress, giveShield, listEvents, play, readProgress, setUp } from './table.js';

const setUpWithSoplo = (pawns, overrides) => setUp(pawns, { hasSoplo: true, ...overrides });
const listBlown = (events) => listEvents(events, 'soplo').map(({ pawn }) => pawn);
// An opponent 9 squares ahead of a red pawn on 4.
const OPPONENT_AHEAD = [findYellowProgress(13), 40];

describe('soplo', () => {
  it('blows the pawn that could have captured and moved only one die', () => {
    const { match, events } = play(setUpWithSoplo([[4, 30], OPPONENT_AHEAD]), [6, 3], [0, 3], [1, 6]);
    assert.deepEqual(readProgress(match, 0), [JAIL, 36]);
    assert.deepEqual(listEvents(events, 'soplo'), [{ type: 'soplo', player: 0, pawn: 0, spared: [{ player: 1, pawn: 0 }] }]);
  });

  it('blows the pawn that could have captured and stayed where it was', () => {
    const { match } = play(setUpWithSoplo([[4, 30, 45], [findYellowProgress(13), 40, 50]]), [6, 3], [1, 6], [2, 3]);
    assert.deepEqual(readProgress(match, 0), [JAIL, 36, 48]);
  });

  it('blows two pawns that could each capture with one die', () => {
    const match = setUpWithSoplo([[3, 20, 45], [findYellowProgress(9), findYellowProgress(23), 50]]);
    assert.deepEqual(listBlown(play(match, [6, 3], [2, 9]).events), [0, 1]);
  });

  it('counts two captures that need the same die as one', () => {
    const match = setUpWithSoplo([[3, 20, 45], [findYellowProgress(9), findYellowProgress(26), 50]]);
    assert.deepEqual(listBlown(play(match, [6, 3], [2, 9]).events), [0]);
  });

  it('is nothing when as many pawns captured as could', () => {
    const match = setUpWithSoplo([[3, 20, 45], [findYellowProgress(9), findYellowProgress(26), 50]]);
    assert.deepEqual(listBlown(play(match, [6, 3], [1, 6], [2, 3]).events), []);
  });

  it('blows only the one that did not capture when the other did', () => {
    const match = setUpWithSoplo([[3, 20, 45], [findYellowProgress(9), findYellowProgress(23), 50]]);
    assert.deepEqual(listBlown(play(match, [6, 3], [0, 6], [2, 3]).events), [1]);
  });

  it('is off unless turned on', () => {
    const { match } = play(setUp([[4, 30], OPPONENT_AHEAD]), [6, 3], [1, 9]);
    assert.deepEqual(readProgress(match, 0), [4, 39]);
  });

  it('is never for a capture a shield would stop', () => {
    const match = giveShield(setUpWithSoplo([[4, 30], OPPONENT_AHEAD]), 1, 0);
    assert.deepEqual(listBlown(play(match, [6, 3], [1, 9]).events), []);
  });

  it('is not stopped by a shield', () => {
    const match = giveShield(setUpWithSoplo([[4, 30], OPPONENT_AHEAD]), 0, 0);
    const { match: after } = play(match, [6, 3], [1, 9]);
    assert.deepEqual(readProgress(after, 0), [JAIL, 39]);
    assert.equal(after.players[0].pawns[0].hasShield, false);
  });

  it('leaves alone a pawn that already went to jail on what it found', () => {
    const match = setUpWithSoplo([[4, 30], OPPONENT_AHEAD], { effects: { 7: { type: 'jail' } } });
    assert.deepEqual(listBlown(play(match, [6, 3], [0, 3], [1, 6]).events), []);
  });

  it('ignores what a pawn finds by chance', () => {
    const match = setUpWithSoplo([[3, 30], [findYellowProgress(14), 50]], { effects: { 10: { type: 'booster', distance: 4 } } });
    assert.deepEqual(listBlown(play(match, [3, 4], [0, 7]).events), []);
  });

  it('gives the screen no sign of a capture before the move', () => {
    const { match } = startRoll(setUpWithSoplo([[4, 30], OPPONENT_AHEAD]), [6, 3]);
    assert.doesNotMatch(JSON.stringify(match.roll), /captur|spared/);
  });

  it('keeps the extra roll of a double', () => {
    const match = setUpWithSoplo([[4, 30], [findYellowProgress(8), 40]]);
    const { match: after, events } = play(match, [2, 2], [1, 4]);
    assert.deepEqual(listBlown(events), [0]);
    assert.equal(after.turn, 0);
  });
});

describe('soplo on a double 1', () => {
  // A red pawn on 4 captures on 25 with 21, and on 6 with 2.
  const setUpTable = (opponent) => setUpWithSoplo([[4, 30], [findYellowProgress(opponent), 50]]);

  it('compares a 2 only with the plays of 2', () => {
    assert.deepEqual(listBlown(play(setUpTable(25), [1, 1], [1, 2]).events), []);
    assert.deepEqual(listBlown(play(setUpTable(6), [1, 1], [1, 2]).events), [0]);
  });

  it('compares a 21 only with the plays of 21', () => {
    assert.deepEqual(listBlown(play(setUpTable(6), [1, 1], [1, 21]).events), []);
    assert.deepEqual(listBlown(play(setUpTable(25), [1, 1], [1, 21]).events), [0]);
  });
});
