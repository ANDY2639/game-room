import { readFileSync } from 'node:fs';
import { mock } from 'node:test';
import { JSDOM } from 'jsdom';
import { startApp } from '../../www/games/snakes-and-ladders/src/app.js';
import { createGame } from '../../www/games/snakes-and-ladders/src/rules.js';

const html = readFileSync(new URL('../../www/games/snakes-and-ladders/index.html', import.meta.url), 'utf8');
const TABLE_KEY = 'escaleras-serpientes';
const WINS_KEY = 'escaleras-serpientes-historico';
const FRAME_MS = 16;
const TICK_MS = 10;
// With this chance every throw is a 3.
const ALWAYS_THREE = () => 0.45;

// A saved table with a match prepared for the test. Every name is a player, standing where positions says.
export function saveMatch({ names = ['Ana', 'Luis'], positions = names.map(() => 0), computers = [], effects = false, ...options }) {
  const seats = names.map((name, index) => ({ name, cpu: computers.includes(name), color: index }));
  const game = createGame(seats.map((seat, index) => ({ ...seat, seat: index })), { jumps: {}, sixAgain: false, ...options });
  return {
    seats, count: names.length, sixAgain: false,
    game: { ...game, players: game.players.map((player, index) => ({ ...player, pos: positions[index] })) },
    settings: { sound: true, vibration: true, effects, look: 'dark', level: 'normal', reshuffle: 0, disabled: [] },
  };
}

// Needs the timers of node:test mocked, since time only passes with advance.
export function openApp({ table, wins, random = ALWAYS_THREE, canVibrate = true, isSystemDark = false, isStorageBlocked = false } = {}) {
  const { window } = new JSDOM(html, { url: 'http://localhost/games/snakes-and-ladders/' });
  const { document } = window;
  const vibrations = [];
  const createContext = mock.fn(() => { throw new Error('no audio here'); });
  const systemTheme = Object.assign(new window.EventTarget(), { matches: isSystemDark });
  window.matchMedia = () => systemTheme;
  window.scrollTo = () => {};
  window.requestAnimationFrame = (callback) => setTimeout(() => callback(Date.now()), FRAME_MS);
  if (canVibrate) window.navigator.vibrate = (pattern) => vibrations.push(pattern);
  if (table) window.localStorage.setItem(TABLE_KEY, JSON.stringify(table));
  if (wins) window.localStorage.setItem(WINS_KEY, JSON.stringify(wins));
  if (isStorageBlocked) Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } });
  startApp(window, { random, createContext });

  const find = (selector) => document.querySelector(selector);
  const findAll = (selector) => [...document.querySelectorAll(selector)];
  const read = (key) => JSON.parse(window.localStorage.getItem(key));
  return {
    document, vibrations, find, findAll,
    click: (selector) => find(selector).dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true })),
    write(selector, value) {
      const field = find(selector);
      field.value = value;
      field.dispatchEvent(new window.Event('input', { bubbles: true }));
    },
    press: (key) => document.dispatchEvent(new window.KeyboardEvent('keydown', { key, bubbles: true })),
    text: (selector) => find(selector).textContent.trim(),
    texts: (selector) => findAll(selector).map((node) => node.textContent.trim()),
    hasSounded: () => createContext.mock.callCount() > 0,
    // Everything on the page that a player reads or a screen reader says, hidden screens included.
    allWords: () => [
      document.title,
      find('meta[name=description]').content,
      document.body.textContent,
      ...findAll('[aria-label], [placeholder]').flatMap((node) => [node.getAttribute('aria-label'), node.getAttribute('placeholder')]),
    ].join('\n'),
    isVisible: (selector) => !find(selector).closest('[hidden]'),
    changeSystemTheme(isDark) {
      systemTheme.matches = isDark;
      systemTheme.dispatchEvent(new window.Event('change'));
    },
    readTable: () => read(TABLE_KEY),
    readWins: () => read(WINS_KEY),
    reload: () => openApp({ table: read(TABLE_KEY), wins: read(WINS_KEY), random, canVibrate, isSystemDark }),
  };
}

// Opens the game with a saved match and goes on with it.
export function resumeMatch(options) {
  const app = openApp(options);
  app.click('#resume');
  return app;
}

export async function advance(ms) {
  for (let elapsed = 0; elapsed < ms; elapsed += TICK_MS) {
    mock.timers.tick(TICK_MS);
    await new Promise(setImmediate);
  }
}

export async function advanceUntil(isDone, limitMs = 60_000) {
  for (let elapsed = 0; !isDone(); elapsed += TICK_MS) {
    if (elapsed > limitMs) throw new Error(`Still waiting after ${limitMs} ms: ${isDone}`);
    await advance(TICK_MS);
  }
}
