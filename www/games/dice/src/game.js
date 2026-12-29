import { addDie, canAddDie, canRemoveDie, removeDie } from './dice-set.js';
import { recordThrow } from './history.js';
import { findDoubles } from './result.js';

// Holds what is on the tray and what may happen next. How it looks and sounds belongs to the parts it is given.
export function createGame({ storage, stage, sounds, celebration, screen, random }) {
  let state = { ...storage.load(), isRolling: false, hasResult: false };

  const show = (changes) => {
    state = { ...state, ...changes };
    screen.update(state);
  };

  const change = (changes) => {
    show(changes);
    const { dice, isMuted, history } = state;
    storage.save({ dice, isMuted, history });
  };

  const changeDice = (dice) => {
    celebration.stop();
    change({ dice, hasResult: false });
    stage.showDice(dice);
  };

  const celebrateDoubles = (dice) => {
    const doubles = findDoubles(dice);
    if (!doubles.length) return;
    stage.highlight(doubles);
    celebration.start();
    sounds.playDouble();
  };

  sounds.setMuted(state.isMuted);
  stage.showDice(state.dice);
  show({});

  return {
    addDie(kind) {
      if (!state.isRolling && canAddDie(state.dice)) changeDice(addDie(state.dice, kind, random));
    },
    removeDie(kind) {
      if (!state.isRolling && canRemoveDie(state.dice, kind)) changeDice(removeDie(state.dice, kind));
    },
    async throwDice() {
      if (state.isRolling) return;
      celebration.stop();
      show({ isRolling: true, hasResult: false });
      const dice = await stage.throwDice(state.dice.map(({ kind }) => kind));
      change({ dice, history: recordThrow(state.history, dice), isRolling: false, hasResult: true });
      celebrateDoubles(dice);
    },
    toggleMute() {
      change({ isMuted: !state.isMuted });
      sounds.setMuted(state.isMuted);
    },
    clearHistory() {
      change({ history: [] });
    },
  };
}
