import { startApp } from './app.js';

startApp(window, { random: Math.random, createContext: () => new AudioContext() });
