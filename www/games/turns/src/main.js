import { findLocalStorage } from '../../../shared/storage.js';
import { createGame } from './game.js';
import { createScreen } from './screen.js';
import { createSounds } from './sounds.js';
import { createStage } from './stage.js';
import { createStorage } from './storage.js';
import { watchTouches } from './touches.js';

const pad = document.querySelector('[data-pad]');
const stillness = matchMedia('(prefers-reduced-motion: reduce)');
const stage = createStage(document.querySelector('[data-area]'));
const screen = createScreen(document, {
  onChooseMode: (mode) => game.chooseMode(mode),
  onMute: () => game.toggleMute(),
  onStartOver: () => game.startOver(),
});

const game = createGame({
  storage: createStorage(findLocalStorage(window)),
  sounds: createSounds({ createContext: () => new AudioContext() }),
  views: [screen, stage],
  isStill: () => stillness.matches,
  random: Math.random,
});

watchTouches(pad, {
  onPlace: game.placeFinger,
  onMove: game.moveFinger,
  onLift: game.liftFinger,
  onClick: (spot) => game.click({ spot, touchedId: stage.findFingerId(spot) }),
});
new ResizeObserver(stage.fit).observe(pad);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) game.leave();
});
