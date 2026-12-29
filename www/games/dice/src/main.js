import { createCelebration } from './celebration.js';
import { createFlatStage } from './flat-stage.js';
import { createGame } from './game.js';
import { createScreen } from './screen.js';
import { createSounds } from './sounds.js';
import { createStage } from './stage.js';
import { createStorage } from './storage.js';

const { random } = Math;
const container = document.querySelector('[data-stage]');
const stillness = matchMedia('(prefers-reduced-motion: reduce)');
const sounds = createSounds({ createContext: () => new AudioContext(), random });

function createBestStage() {
  try {
    return createStage(container, { random, sounds, isStill: () => stillness.matches });
  } catch {
    return createFlatStage(container, { random });
  }
}

// Even reading the property can fail, where the browser blocks storage.
function findLocalStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

for (const type of ['pointerdown', 'keydown', 'click']) document.addEventListener(type, sounds.unlock, { capture: true });

// The numbers are painted on the dice, so their font has to be there first.
await document.fonts.load('40px "Lilita One"').catch(() => {});

const game = createGame({
  storage: createStorage(findLocalStorage()),
  stage: createBestStage(),
  sounds,
  celebration: createCelebration(document.querySelector('[data-tray]'), { random }),
  screen: createScreen(document, {
    onThrow: () => game.throwDice(),
    onAdd: (kind) => game.addDie(kind),
    onRemove: (kind) => game.removeDie(kind),
    onMute: () => game.toggleMute(),
    onClearHistory: () => game.clearHistory(),
  }),
  random,
});
