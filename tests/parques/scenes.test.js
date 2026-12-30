import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { JAIL } from '../../www/games/parques/src/board.js';
import { groupScenes } from '../../www/games/parques/src/scenes.js';
import { findYellowProgress, giveShield, play, setUp } from './table.js';

const readScenes = ({ match, events }) => groupScenes(events, match.players).map(({ events: together, sign }) => [together.map(({ type }) => type), sign?.title ?? null]);
const setUpWithEffect = (effect) => setUp([[1, JAIL], [JAIL, JAIL]], { effects: { 6: effect } });

describe('parques scenes', () => {
  it('leave alone the events without a sign', () => {
    assert.deepEqual(readScenes(play(setUp([[1, JAIL], [JAIL, JAIL]]), [2, 3], [0, 5])), [[['move'], null], [['next-turn'], null]]);
  });

  it('join a help or a trap with what it does to the pawn', () => {
    const readSceneOf = (effect) => readScenes(play(setUpWithEffect(effect), [2, 3], [0, 5]))[1];
    assert.deepEqual(readSceneOf({ type: 'booster', distance: 3 }), [['found', 'move'], '¡Impulso!']);
    assert.deepEqual(readSceneOf({ type: 'mine', distance: 3 }), [['found', 'move'], '¡Mina!']);
    assert.deepEqual(readSceneOf({ type: 'jail' }), [['found', 'jailed'], '¡A la cárcel!']);
    assert.deepEqual(readSceneOf({ type: 'rocket' }), [['found', 'move'], '¡Supercohete!']);
    assert.deepEqual(readSceneOf({ type: 'exit' }), [['found', 'move'], '¡A la salida!']);
    assert.deepEqual(readSceneOf({ type: 'sleep' }), [['found'], '¡A dormir!']);
  });

  it('join a swap with the help that brought it', () => {
    const match = { ...setUpWithEffect({ type: 'swap' }), players: setUp([[1, JAIL], [findYellowProgress(9), JAIL]]).players };
    assert.deepEqual(readScenes(play(match, [2, 3], [0, 5]))[1], [['found', 'swap'], '¡Cambio de lugar!']);
  });

  it('tell with a single sign that a shield stopped a trap', () => {
    const shielded = giveShield(setUpWithEffect({ type: 'mine', distance: 3 }), 0, 0);
    assert.deepEqual(readScenes(play(shielded, [2, 3], [0, 5]))[1], [['found', 'shield-used'], '¡Te salvaste!']);
  });

  it('keep the capture after a booster as a scene of its own', () => {
    const match = { ...setUpWithEffect({ type: 'booster', distance: 3 }), players: setUp([[1, JAIL], [findYellowProgress(9), JAIL]]).players };
    assert.deepEqual(readScenes(play(match, [2, 3], [0, 5])).slice(1, 3), [[['found', 'move'], '¡Impulso!'], [['capture'], '¡Pum!']]);
  });

  it('do not join the shield that stops a capture with the move before it', () => {
    const match = giveShield(setUp([[1, JAIL], [findYellowProgress(6), JAIL]]), 1, 0);
    assert.deepEqual(readScenes(play(match, [2, 3], [0, 5])).slice(0, 2), [[['move'], null], [['shield-used'], '¡Se salvó!']]);
  });
});
