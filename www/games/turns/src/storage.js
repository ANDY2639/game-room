import { createSafeStorage } from '../../../shared/storage.js';

const SETTINGS_KEY = 'turns-settings';

export function createStorage(localStorage) {
  const { read, write } = createSafeStorage(localStorage);

  return {
    load: () => ({ isMuted: read(SETTINGS_KEY)?.isMuted === true }),
    save: ({ isMuted }) => write(SETTINGS_KEY, { isMuted }),
  };
}
