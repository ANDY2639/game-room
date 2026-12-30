import { createSafeStorage } from '../../../shared/storage.js';
import { MAX_DICE } from './dice-set.js';
import { HISTORY_LIMIT } from './history.js';
import { isFaceValue } from './kinds.js';

const SETTINGS_KEY = 'dice-settings';
const HISTORY_KEY = 'dice-history';
const FIRST_DICE = [{ kind: 'd6', value: 5 }];

const isDie = (die) => isFaceValue(die?.kind, die?.value);
const isThrow = (dice) => Array.isArray(dice) && dice.length > 0 && dice.length <= MAX_DICE && dice.every(isDie);

export function createStorage(localStorage) {
  const { read, write } = createSafeStorage(localStorage);

  return {
    load() {
      const settings = read(SETTINGS_KEY);
      const history = read(HISTORY_KEY);
      return {
        dice: isThrow(settings?.dice) ? settings.dice : FIRST_DICE,
        isMuted: settings?.isMuted === true,
        history: Array.isArray(history) ? history.filter(isThrow).slice(0, HISTORY_LIMIT) : [],
      };
    },
    save({ dice, isMuted, history }) {
      write(SETTINGS_KEY, { dice, isMuted });
      write(HISTORY_KEY, history);
    },
  };
}
