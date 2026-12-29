import { addThrow, flipCoins, NO_THROWS, resizeCoins } from './coins.js';

// Holds what the coins show and what may happen next. How it looks and sounds belongs to the parts it is given.
export function createGame({ storage, stage, sounds, screen, random }) {
  const loaded = storage.load();
  let state = { ...loaded, sides: resizeCoins([], loaded.coinCount), isFlying: false, hasResult: false };

  const show = (changes) => {
    state = { ...state, ...changes };
    screen.update(state);
  };

  const change = (changes) => {
    show(changes);
    storage.save(state);
  };

  sounds.setMuted(state.isMuted);
  stage.showCoins(state.sides);
  show({});

  return {
    async flipCoins() {
      if (state.isFlying) return;
      const sides = flipCoins(state.coinCount, random);
      show({ isFlying: true, hasResult: false });
      sounds.playFlip(sides);
      await stage.flipCoins(sides);
      change({ ...addThrow(state, sides), sides, isFlying: false, hasResult: true });
    },
    chooseCoinCount(coinCount) {
      if (state.isFlying || coinCount === state.coinCount) return;
      const sides = resizeCoins(state.sides, coinCount);
      change({ coinCount, sides, hasResult: false });
      stage.showCoins(sides);
    },
    toggleMute() {
      change({ isMuted: !state.isMuted });
      sounds.setMuted(state.isMuted);
    },
    startOver() {
      change({ ...NO_THROWS, hasResult: false });
    },
  };
}
