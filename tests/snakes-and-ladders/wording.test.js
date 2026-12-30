import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { describePlace, describeTurn, SAVED_MESSAGE, trapMessage } from '../../www/games/snakes-and-ladders/src/wording.js';

const describeResult = (result) => describeTurn('Ana', 3, { steps: [7], trap: null, blocked: false, jump: null, again: false, ...result });

describe('wording of a place', () => {
  it('gives the cell, or says that the pawn is still off the board', () => {
    assert.equal(describePlace(34), 'Casilla 34');
    assert.equal(describePlace(0), 'Inicio');
  });
});

describe('wording of a turn', () => {
  it('says where the pawn arrived, bounced or won', () => {
    assert.equal(describeResult({ steps: [5, 6, 7] }), 'Ana sacó 3 y llegó a 7.');
    assert.equal(describeResult({ steps: [100, 99, 98] }), 'Ana sacó 3 y rebotó a 98.');
    assert.equal(describeResult({ steps: [98, 99, 100] }), 'Ana sacó 3 y llegó justo a 100.');
  });

  it('adds what was found, the jump and the repeated turn', () => {
    const trap = { cell: 7, type: 'back', to: 4 };
    assert.equal(describeResult({ trap }), 'Ana sacó 3 y llegó a 7. Caíste en una trampa. Retrocedes 3 casillas.');
    assert.equal(describeResult({ trap, blocked: true }), 'Ana sacó 3 y llegó a 7. Caíste en una trampa. La burbuja evitó la trampa.');
    assert.equal(describeResult({ jump: { kind: 'ladder', to: 30 }, again: true }), 'Ana sacó 3 y llegó a 7. ¡Escalera! Sube a 30. Repite turno.');
    assert.equal(describeResult({ jump: { kind: 'snake', to: 2 } }), 'Ana sacó 3 y llegó a 7. ¡Serpiente! Baja a 2.');
  });
});

describe('wording of a sign', () => {
  it('says what was found and what it does', () => {
    const signs = [['bonus', 13], ['bonus', 11], ['rocket', 91], ['bubble', 10], ['back', 9], ['sleep', 10], ['reset', 1]]
      .map(([type, to]) => Object.values(trapMessage({ cell: 10, type, to })));
    assert.deepEqual(signs, [
      ['¡Ayuda!', 'Caíste en una ayuda', 'Avanzas 3 casillas'],
      ['¡Ayuda!', 'Caíste en una ayuda', 'Avanzas 1 casilla'],
      ['¡Supercohete!', 'Caíste en la superayuda', 'Subes hasta la casilla 91'],
      ['¡Burbuja!', 'Caíste en una ayuda', 'Te salva de la próxima trampa'],
      ['¡Trampa!', 'Caíste en una trampa', 'Retrocedes 1 casilla'],
      ['¡Trampa!', 'Caíste en una trampa', 'Pierdes tu próximo turno'],
      ['¡Megatrampa!', 'Caíste en la peor trampa', 'Vuelves a la casilla 1'],
    ]);
    assert.equal(SAVED_MESSAGE.effect, 'Te protegió de la trampa');
  });
});
