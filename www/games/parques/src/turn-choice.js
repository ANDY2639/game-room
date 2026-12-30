// What a person decides with the dice on the table: 2 or 21, which pawn and how far.
import { LEAP_VALUE } from './plays.js';
import { listMovablePawns } from './turn.js';

const ANSWERS = [
  { label: '2', detail: 'Con una o dos\u{a0}fichas', isKept: (value) => value !== LEAP_VALUE },
  { label: `${LEAP_VALUE}`, detail: 'Con una sola\u{a0}ficha', isKept: (value) => value === LEAP_VALUE },
];

// ask puts words and buttons on the card of the player. getTurn says how much their side of the table is turned.
export function createTurnChoice({ table, ask, getTurn }) {
  const askForLeap = () => new Promise((resolve) => {
    ask('¿Quieres jugar 2\u{a0}o\u{a0}21?', ANSWERS.map(({ label, detail, isKept }) => ({ label, detail, onTap: () => resolve(isKept) })));
  });

  async function listOptions(match) {
    const options = listMovablePawns(match);
    if (!options.some(({ values }) => values.includes(LEAP_VALUE))) return options;
    const isKept = await askForLeap();
    return options.map(({ pawn, values }) => ({ pawn, values: values.filter(isKept) })).filter(({ values }) => values.length);
  }

  const choosePawn = (player, options) => new Promise((resolve) => {
    let chosen = null;

    const play = (value) => {
      table.withdrawPawns();
      resolve({ pawn: chosen, value });
    };

    function release() {
      chosen = null;
      table.closeBubble();
      ask('Toca una ficha', []);
    }

    function touch(pawn) {
      // Touched again, a pawn uncovers what its bubble was hiding.
      if (pawn === chosen) {
        release();
        return;
      }
      chosen = pawn;
      const { values } = options.find((option) => option.pawn === pawn);
      table.openBubble(pawn, { values, turn: getTurn(), onChoose: play });
      ask('¿Cuánto mueves?', values.toReversed().map((value) => ({ label: `Mover ${value}`, onTap: () => play(value) })));
    }

    table.offerPawns(player, options.map(({ pawn }) => pawn), touch);
    if (options.length === 1) touch(options[0].pawn);
    else release();
  });

  return {
    async choose(match) {
      const options = await listOptions(match);
      const [{ pawn, values }] = options;
      return options.length === 1 && values.length === 1 ? { pawn, value: values[0] } : choosePawn(match.turn, options);
    },
  };
}
