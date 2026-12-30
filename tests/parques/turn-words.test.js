import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { JAIL } from '../../www/games/parques/src/board.js';
import { describeRollPrompt, describeStanding, listStates } from '../../www/games/parques/src/turn-words.js';
import { giveShield, setUp, STAR } from './table.js';

const readStates = (player) => listStates(player).map(({ text }) => text);

describe('parques cards, in words', () => {
  it('count the pawns in jail and in the star, and say nothing of the others', () => {
    const { players } = setUp([[JAIL, JAIL, 5, STAR], [JAIL, 3, 4, 5], [1, 2, 3, 4], [STAR, STAR, STAR, 2]]);
    assert.deepEqual(players.map((player) => describeStanding(player, players.length)), [
      ['2 fichas en la cárcel', '1 ficha en la meta'], ['1 ficha en la cárcel'], [], ['3 fichas en la meta'],
    ]);
  });

  it('say who has a shield ready', () => {
    const { players } = giveShield(setUp([[3, 4], [3, 4]]), 1, 0);
    assert.deepEqual(players.map(readStates), [[], ['Escudo listo']]);
  });

  it('say everything that is active for a player', () => {
    const { players: [player] } = giveShield(setUp([[3, 4], [3, 4]]), 0, 0);
    const frozen = { ...player, isAsleep: true, nextDice: 'golden', pawns: player.pawns.with(1, { ...player.pawns[1], freeze: 'this-turn' }) };
    assert.deepEqual(readStates(frozen), ['Escudo listo', 'Ficha congelada', 'Duerme 1 turno', 'Dado dorado']);
    assert.deepEqual(readStates({ ...player, pawns: [], nextDice: 'bad' }), ['Dado malo']);
  });
});

describe('parques prompt to roll', () => {
  const read = (match, reasons) => describeRollPrompt(match, reasons);

  it('tells the player that it is their turn', () => {
    assert.deepEqual(read(setUp([[3, 4], [3, 4]])), { headline: '', instruction: 'Te toca' });
  });

  it('says which of the three tries it is with every pawn in jail', () => {
    const locked = setUp([[JAIL, JAIL], [3, 4]]);
    assert.equal(read(locked).instruction, 'Saca un doble. Intento 1 de 3');
    assert.equal(read({ ...locked, jailTries: 2 }).instruction, 'Saca un doble. Intento 3 de 3');
  });

  it('has the tries too when the rest are already in the star', () => {
    assert.match(read(setUp([[JAIL, STAR], [3, 4]])).instruction, /Intento 1 de 3/);
  });

  it('says which try it is in an extra roll too', () => {
    assert.equal(read(setUp([[JAIL, JAIL], [3, 4]]), ['double']).instruction, 'Vuelves a tirar. Intento 1 de 3');
  });

  it('celebrates a double, and gives the roll for any other reason', () => {
    const match = setUp([[3, 4], [3, 4]]);
    assert.deepEqual(read(match, ['double', 'capture']), { headline: '¡Doble!', instruction: 'Vuelves a tirar' });
    assert.deepEqual(read(match, ['star']), { headline: '', instruction: 'Vuelves a tirar' });
  });

  it('says that the dice of this roll are golden or bad, unless it is a single die', () => {
    const readHeadline = (nextDice, progress = [3, 4]) => {
      const match = setUp([progress, [3, 4]]);
      match.players[0].nextDice = nextDice;
      return read(match).headline;
    };
    assert.deepEqual([readHeadline('golden'), readHeadline('bad'), readHeadline('golden', [STAR, STAR - 1])], ['¡Dado dorado!', 'Dado malo', '']);
  });

  it('says when the machine plays', () => {
    const match = setUp([[3, 4], [3, 4]]);
    match.players[0].isMachine = true;
    assert.equal(read(match).instruction, 'Juega la máquina');
  });
});
