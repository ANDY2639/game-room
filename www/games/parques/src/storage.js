import { createSafeStorage, findLocalStorage } from '../../../shared/storage.js';
import { createSettings } from './settings.js';

const MATCH_KEY = 'parques-match';
const SETTINGS_KEY = 'parques-settings';

export function createStorage(window) {
  const { read, write } = createSafeStorage(findLocalStorage(window));
  return {
    loadMatch() {
      const match = read(MATCH_KEY);
      return match?.players ? { hasSoplo: createSettings().hasSoplo, ...match } : null;
    },
    // null forgets the match.
    saveMatch: (match) => write(MATCH_KEY, match),
    // Only what is still a setting: the rest keeps its usual value.
    loadSettings() {
      const settings = createSettings();
      const saved = Object.entries(read(SETTINGS_KEY) ?? {}).filter(([name]) => name in settings);
      return { ...settings, ...Object.fromEntries(saved) };
    },
    saveSettings: (settings) => write(SETTINGS_KEY, settings),
  };
}
