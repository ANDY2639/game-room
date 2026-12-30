import { startApp } from './app.js';
import { createMatchScreen } from './match-screen.js';
import { createSounds } from './sounds.js';

startApp(window, { random: Math.random, sounds: createSounds({ createContext: () => new AudioContext() }), createMatchScreen });
