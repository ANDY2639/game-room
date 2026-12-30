import { LEVELS } from './boards.js';

export const DEFAULT_SETTINGS = {
  sound: true, vibration: true, effects: true, look: 'system', level: 'normal', reshuffle: 3, disabled: [], sixAgain: true,
};

// The settings with a row of buttons: each value and what its button says.
export const CHOICES = {
  look: [['system', 'Automático'], ['light', 'Claro'], ['dark', 'Oscuro']],
  level: Object.entries(LEVELS).map(([id, { label }]) => [id, label]),
  reshuffle: [[2, '2 rondas'], [3, '3 rondas'], [0, 'Nunca']],
};
