import { COIN_COUNTS, isSide, LATEST_LIMIT, NO_THROWS } from './coins.js';

const SETTINGS_KEY = 'coin-flip-settings';
const THROWS_KEY = 'coin-flip-throws';

const isCount = (value) => Number.isSafeInteger(value) && value >= 0;
const isThrow = (sides) => Array.isArray(sides) && COIN_COUNTS.includes(sides.length) && sides.every(isSide);

// Anything can be found in the browser's storage, and it can also refuse to work: never let that stop the game.
export function createStorage(localStorage) {
  const read = (key) => {
    try {
      return JSON.parse(localStorage.getItem(key));
    } catch {
      return null;
    }
  };
  const write = (key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // The game goes on, it only forgets.
    }
  };

  return {
    load() {
      const settings = read(SETTINGS_KEY);
      const throws = read(THROWS_KEY);
      const { heads, tails } = throws?.totals ?? {};
      return {
        coinCount: COIN_COUNTS.includes(settings?.coinCount) ? settings.coinCount : 1,
        isMuted: settings?.isMuted === true,
        totals: isCount(heads) && isCount(tails) ? { heads, tails } : NO_THROWS.totals,
        latest: Array.isArray(throws?.latest) ? throws.latest.filter(isThrow).slice(0, LATEST_LIMIT) : NO_THROWS.latest,
      };
    },
    save({ coinCount, isMuted, totals, latest }) {
      write(SETTINGS_KEY, { coinCount, isMuted });
      write(THROWS_KEY, { totals, latest });
    },
  };
}
