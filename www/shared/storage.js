// Even reading the property can fail, where the browser blocks storage.
export function findLocalStorage(window) {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

// Anything can be found in the browser's storage, and it can also refuse to work: never let that stop a game.
export function createSafeStorage(localStorage) {
  return {
    read(key) {
      try {
        return JSON.parse(localStorage.getItem(key));
      } catch {
        return null;
      }
    },
    write(key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch {
        // The game goes on, it only forgets.
      }
    },
  };
}
