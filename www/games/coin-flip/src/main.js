import { createGame } from './game.js';
import { createScreen } from './screen.js';
import { createSounds } from './sounds.js';
import { createStage } from './stage.js';
import { createStorage } from './storage.js';

const stillness = matchMedia('(prefers-reduced-motion: reduce)');
const isStill = () => stillness.matches;

// Even reading the property can fail, where the browser blocks storage.
function findLocalStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

const game = createGame({
  storage: createStorage(findLocalStorage()),
  stage: createStage(document.querySelector('[data-stage]'), { isStill }),
  sounds: createSounds({ createContext: () => new AudioContext(), isStill }),
  screen: createScreen(document, {
    onFlip: () => game.flipCoins(),
    onMute: () => game.toggleMute(),
    onStartOver: () => game.startOver(),
    onChooseCoinCount: (coinCount) => game.chooseCoinCount(coinCount),
  }),
  random: Math.random,
});
