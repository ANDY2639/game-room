import { createSafeStorage } from '../../../shared/storage.js';
import { COIN_COUNTS, isSide, LATEST_LIMIT, NO_THROWS } from './coins.js';

const SETTINGS_KEY = 'coin-flip-settings';
const THROWS_KEY = 'coin-flip-throws';

const isCount = (value) => Number.isSafeInteger(value) && value >= 0;
const isThrow = (sides) => Array.isArray(sides) && COIN_COUNTS.includes(sides.length) && sides.every(isSide);

export function createStorage(localStorage) {
  const { read, write } = createSafeStorage(localStorage);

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
