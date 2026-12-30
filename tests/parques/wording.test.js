import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { JAIL } from '../../www/games/parques/src/board.js';
import { describeEvents, describeSigns, EFFECT_NAMES } from '../../www/games/parques/src/wording.js';
import { EFFECT_TYPES } from '../../www/games/parques/src/effects.js';
import { findYellowProgress, giveShield, play, setUp } from './table.js';

const NAMES = ['Ana', 'Beto', 'Caro', 'Dani', 'Eva', 'Fer'];
const setUpNamed = (progressByPlayer, overrides) => {
  const match = setUp(progressByPlayer, overrides);
  return { ...match, players: match.players.map((player, index) => ({ ...player, name: NAMES[index] })) };
};
const listSigns = ({ match, events }) => describeSigns(events, match.players).filter(Boolean);
const listSentences = ({ match, events }) => describeEvents(events, match.players);
// Red lands on square 9, where something is hidden.
const findHidden = (effect, change = (match) => match) => play(change(setUpNamed([[4, 40], [30, 31]], { effects: { 9: effect } })), [5, 2], [0, 5]);

describe('parques signs', () => {
  it('names every help and every trap', () => {
    assert.deepEqual(EFFECT_TYPES.map((type) => EFFECT_NAMES[type]), [
      'Escudo', 'Impulso', 'Tira otra vez', 'Dado dorado', 'Cambio de lugar', 'Supercohete',
      'Mina', 'A dormir', 'Ficha congelada', 'Dado malo', 'A la salida', 'A la cárcel',
    ]);
  });

  it('says what each help does', () => {
    assert.deepEqual(listSigns(findHidden({ type: 'booster', distance: 4 })), [{ kind: 'booster', title: '¡Impulso!', reason: 'Caíste en una ayuda', effect: 'Avanzas 4 casillas' }]);
    assert.deepEqual(listSigns(findHidden({ type: 'shield' })), [{ kind: 'shield', title: '¡Escudo!', reason: 'Caíste en una ayuda', effect: 'Te salva una vez' }]);
    assert.deepEqual(listSigns(findHidden({ type: 'extra-roll' })), [{ kind: 'extra-roll', title: '¡Tira otra vez!', reason: 'Caíste en una ayuda', effect: '¡Vuelves a tirar!' }]);
    assert.deepEqual(listSigns(findHidden({ type: 'golden-dice' })), [{ kind: 'golden-dice', title: '¡Dado dorado!', reason: 'Caíste en una ayuda', effect: 'Tu próximo tiro: solo 4, 5 o 6' }]);
    assert.deepEqual(listSigns(findHidden({ type: 'rocket' })), [{ kind: 'rocket', title: '¡Supercohete!', reason: 'Caíste en la ayuda especial', effect: 'Vas directo a tu recta final' }]);
  });

  it('says what each trap does', () => {
    assert.deepEqual(listSigns(findHidden({ type: 'mine', distance: 4 })), [{ kind: 'mine', title: '¡Mina!', reason: 'Caíste en una trampa', effect: 'Retrocedes 4 casillas' }]);
    assert.deepEqual(listSigns(findHidden({ type: 'sleep' })), [{ kind: 'sleep', title: '¡A dormir!', reason: 'Caíste en una trampa', effect: 'Pierdes un turno' }]);
    assert.deepEqual(listSigns(findHidden({ type: 'jail' })), [{ kind: 'jail', title: '¡A la cárcel!', reason: 'Caíste en la trampa especial', effect: 'Tu ficha queda presa' }]);
    assert.deepEqual(listSigns(findHidden({ type: 'exit' })), [{ kind: 'exit', title: '¡A la salida!', reason: 'Caíste en la trampa especial', effect: 'Tu ficha vuelve a empezar desde la salida' }]);
    assert.deepEqual(listSigns(findHidden({ type: 'freeze' })), [{ kind: 'freeze', title: '¡Ficha congelada!', reason: 'Caíste en una trampa', effect: 'No se mueve en tu próximo turno' }]);
    assert.deepEqual(listSigns(findHidden({ type: 'bad-dice' })), [{ kind: 'bad-dice', title: '¡Dado malo!', reason: 'Caíste en una trampa', effect: 'Tu próximo tiro: solo 1, 2 o 3' }]);
  });

  it('says who the pawn swaps with, or that there is nobody', () => {
    const swap = (rival) => listSigns(play(setUpNamed([[4, 40], [rival, JAIL]], { effects: { 9: { type: 'swap' } } }), [5, 2], [0, 5]));
    assert.deepEqual(swap(findYellowProgress(20)), [{ kind: 'swap', title: '¡Cambio de lugar!', reason: 'Caíste en una ayuda', effect: 'Cambias con Beto' }]);
    assert.equal(swap(findYellowProgress(2))[0].effect, 'No hay con quién cambiar');
  });

  it('counts the squares a mine really sends back, which stop at the exit of the colour', () => {
    const result = play(setUpNamed([[0, 40], [30, 31]], { effects: { 1: { type: 'mine', distance: 4 } } }), [1, 2], [0, 1]);
    assert.equal(listSigns(result)[0].effect, 'Retrocedes 1 casilla');
  });

  it('shows only the shield when it saves the pawn from a trap', () => {
    const result = findHidden({ type: 'mine', distance: 4 }, (match) => giveShield(match, 0, 0));
    assert.deepEqual(listSigns(result), [{ kind: 'shield-used', title: '¡Te salvaste!', reason: 'Tu escudo te salvó de la mina', effect: 'El escudo se gastó' }]);
  });

  it('says what the shield saved the pawn from', () => {
    const say = (type) => listSigns(findHidden({ type }, (match) => giveShield(match, 0, 0)))[0].reason;
    assert.deepEqual(['exit', 'freeze', 'bad-dice'].map(say), ['Tu escudo te salvó de volver a la salida', 'Tu escudo te salvó de congelarte', 'Tu escudo te salvó del dado malo']);
  });

  it('says whose pawn the shield saved from a capture', () => {
    const match = giveShield(setUpNamed([[4, 40], [findYellowProgress(9), 31]]), 1, 0);
    assert.deepEqual(listSigns(play(match, [5, 2], [0, 5])), [{ kind: 'shield-used', title: '¡Se salvó!', reason: 'El escudo salvó a Beto', effect: 'El escudo se gastó' }]);
  });

  it('says who captured whom', () => {
    const [sign] = listSigns(play(setUpNamed([[4, 40], [findYellowProgress(9), 31]]), [5, 2], [0, 5]));
    assert.deepEqual(sign, { kind: 'capture', title: '¡Pum!', reason: 'Ana mató a Beto', effect: '¡Vuelves a tirar!' });
  });

  it('counts the pawns when several of one player are captured, and names every player', () => {
    const { players } = setUpNamed([[4, 5, 6], [4, 5, 6], [4, 5, 6], [4, 5, 6]]);
    const sayCaptured = (...owners) => describeSigns([{ type: 'capture', player: 0, pawn: 0, captured: owners.map((player, pawn) => ({ player, pawn })) }], players)[0].reason;
    assert.equal(sayCaptured(1, 1), 'Ana mató 2 fichas de Beto');
    assert.equal(sayCaptured(1, 2, 3), 'Ana mató a Beto, a Caro y a Dani');
  });

  it('mocks whoever did not capture', () => {
    const match = setUpNamed([[4, 40], [findYellowProgress(9), 31]], { hasSoplo: true });
    const [sign] = listSigns(play(match, [5, 2], [1, 7]));
    assert.deepEqual(sign, { kind: 'soplo', title: '¡Soplo!', reason: 'Ana, no mataste a Beto', effect: 'Tu ficha va a la cárcel', noise: '¡Wah, wah, wah!' });
  });

  it('announces the leap, and nothing for an ordinary move', () => {
    assert.deepEqual(listSigns(play(setUpNamed([[4, 40], [30, 31]]), [1, 1], [0, 21])), [{ kind: 'leap', title: '¡21!' }]);
    assert.deepEqual(listSigns(play(setUpNamed([[4, 40], [30, 31]]), [3, 1], [0, 4])), []);
  });
});

describe('parques sentences for screen readers', () => {
  it('tells a move and whose turn is next', () => {
    assert.deepEqual(listSentences(play(setUpNamed([[4, 40], [30, 31]]), [3, 1], [0, 4])), ['Ana avanza 4 casillas.', 'Le toca a Beto.']);
    assert.equal(listSentences(play(setUpNamed([[4, 40], [30, 31]]), [3, 1], [0, 1]))[0], 'Ana avanza 1 casilla.');
    assert.equal(listSentences(play(setUpNamed([[4, 40], [30, 31]]), [1, 1], [0, 21]))[0], 'Ana salta 21 casillas.');
  });

  it('counts the tries left to leave jail', () => {
    const locked = setUpNamed([[JAIL, JAIL], [30, 31]]);
    const [first, second, third] = [0, 1, 2].map((jailTries) => listSentences(play({ ...locked, jailTries }, [3, 1])));
    assert.deepEqual(first, ['Ana no sacó doble. Le quedan 2 intentos.']);
    assert.deepEqual(second, ['Ana no sacó doble. Le queda 1 intento.']);
    assert.deepEqual(third, ['Ana no sacó doble. No le quedan intentos.', 'Le toca a Beto.']);
  });

  it('tells how many pawns leave jail, and the extra roll', () => {
    assert.deepEqual(listSentences(play(setUpNamed([[JAIL, JAIL], [30, 31]]), [2, 2])), ['Ana saca 2 fichas de la cárcel.', 'Ana vuelve a tirar.']);
    assert.equal(listSentences(play(setUpNamed([[JAIL, 5], [30, 31]]), [2, 2]))[0], 'Ana saca 1 ficha de la cárcel.');
  });

  it('tells what was found and what it did', () => {
    assert.deepEqual(listSentences(findHidden({ type: 'booster', distance: 4 })).slice(1), ['Ana cae en una ayuda: Impulso.', 'El impulso lleva su ficha 4 casillas adelante.']);
    assert.deepEqual(listSentences(findHidden({ type: 'mine', distance: 4 })).slice(1), ['Ana cae en una trampa: Mina.', 'La mina devuelve su ficha 4 casillas.']);
    assert.deepEqual(listSentences(findHidden({ type: 'jail' })).slice(1), ['Ana cae en la trampa especial: A la cárcel.', 'La ficha de Ana va a la cárcel.']);
    assert.equal(listSentences(findHidden({ type: 'sleep' }, (match) => giveShield(match, 0, 0)))[2], 'El escudo salvó a Ana y se gastó.');
  });

  it('tells the specials, the swap, the ice and the dice', () => {
    const tell = (type) => listSentences(findHidden({ type })).slice(1);
    assert.deepEqual(tell('rocket'), ['Ana cae en la ayuda especial: Supercohete.', 'El supercohete lleva su ficha directo a su recta final.']);
    assert.deepEqual(tell('exit'), ['Ana cae en la trampa especial: A la salida.', 'Su ficha vuelve a empezar desde la salida.']);
    assert.deepEqual(tell('freeze'), ['Ana cae en una trampa: Ficha congelada. No se mueve en su próximo turno.']);
    assert.deepEqual(tell('golden-dice'), ['Ana cae en una ayuda: Dado dorado. En su próximo tiro solo sale 4, 5 o 6.']);
    assert.deepEqual(tell('bad-dice'), ['Ana cae en una trampa: Dado malo. En su próximo tiro solo sale 1, 2 o 3.']);
    const swap = (rival) => listSentences(play(setUpNamed([[4, 40], [rival, JAIL]], { effects: { 9: { type: 'swap' } } }), [5, 2], [0, 5])).slice(1);
    assert.deepEqual(swap(findYellowProgress(20)), ['Ana cae en una ayuda: Cambio de lugar.', 'La ficha de Ana cambia de lugar con una de Beto.']);
    assert.deepEqual(swap(findYellowProgress(2)), ['Ana cae en una ayuda: Cambio de lugar. No hay con quién cambiar.']);
  });

  it('tells the thaw and the special dice that are spent', () => {
    const { players } = setUpNamed([[4, 40], [30, 31]]);
    assert.deepEqual(describeEvents([{ type: 'thaw', player: 0, pawn: 0 }, { type: 'dice-spent', player: 1, dice: 'golden' }, { type: 'dice-spent', player: 1, dice: 'bad' }], players), [
      'La ficha de Ana se descongela.', 'Beto gastó el dado dorado.', 'Beto gastó el dado malo.',
    ]);
  });

  it('tells a capture and a soplo', () => {
    const progress = [[4, 40], [findYellowProgress(9), 31]];
    assert.equal(listSentences(play(setUpNamed(progress), [5, 2], [0, 5]))[1], 'Ana mató a Beto.');
    assert.ok(listSentences(play(setUpNamed(progress, { hasSoplo: true }), [5, 2], [1, 7])).includes('¡Soplo! Ana no mató a Beto. Su ficha va a la cárcel.'));
  });

  it('tells the turn lost by whoever sleeps, a roll nobody can play, the star and the win', () => {
    const say = (event) => describeEvents([event], setUpNamed([[4, 40], [30, 31]]).players)[0];
    assert.equal(say({ type: 'turn-skipped', player: 1 }), 'Beto está durmiendo y pierde el turno.');
    assert.equal(say({ type: 'no-move', player: 0 }), 'Ana no puede mover.');
    assert.equal(say({ type: 'star', player: 0, pawn: 1 }), 'Una ficha de Ana llega a la meta.');
    assert.equal(say({ type: 'win', player: 1 }), '¡Ganó Beto!');
  });
});
