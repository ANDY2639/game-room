// A match on its screen, played the way people do: by what they read and touch. The clock only moves when a test says so.
import { mock } from 'node:test';
import { DIE_FACES } from '../../www/games/parques/src/match.js';
import { createMatchScreen } from '../../www/games/parques/src/match-screen.js';
import { openPage } from './page.js';

const STEP_MS = 50;
const flush = () => new Promise(setImmediate);

export function openMatchPage(match, { isStill = false, isMuted = false } = {}) {
  const page = openPage();
  const { window, document } = page;
  const container = document.querySelector('[data-screen=match]');
  for (const screen of document.querySelectorAll('[data-screen]')) screen.hidden = screen !== container;
  const dice = [];
  const log = { matches: [], wins: [], leaves: 0, sounds: [], buzzes: [], animations: 0 };
  window.matchMedia = () => ({ matches: isStill });
  window.Element.prototype.animate = () => { log.animations += 1; };

  const sound = {
    isMuted,
    play: (name) => log.sounds.push(name),
    toggleMute() { sound.isMuted = !sound.isMuted; },
  };
  const screen = createMatchScreen({
    container, match, sound,
    vibrate: (pattern) => log.buzzes.push(pattern),
    onChange: (changed) => log.matches.push(changed),
    onWin: (won) => log.wins.push(won),
    onLeave: () => { log.leaves += 1; },
    // The dice a test asks for, and then any.
    random: () => (dice.length ? (dice.shift() - 0.5) / DIE_FACES : Math.random()),
  });

  const read = (node) => node.textContent.replace(/\s+/g, ' ').trim();
  const findCard = (name) => page.findShown('section section').find((card) => card.querySelector('h2').textContent === name);
  const findActiveCard = () => page.findShown('[aria-current=true]')[0];

  async function pass(time) {
    for (let elapsed = 0; elapsed < time; elapsed += STEP_MS) {
      mock.timers.tick(STEP_MS);
      await flush();
    }
  }

  async function passUntil(isReady, limit = 60_000) {
    for (let elapsed = 0; !isReady(); elapsed += STEP_MS) {
      if (elapsed > limit) throw new Error(`Still waiting. The card says: ${read(findActiveCard())}`);
      await pass(STEP_MS);
    }
  }

  const findPawn = (name, number) => [...document.querySelectorAll('button')].find((button) => button.getAttribute('aria-label')?.startsWith(`Ficha ${number} de ${name}:`));

  return {
    ...page, container, screen, log, sound, pass, passUntil, findCard, findPawn,
    readCard: (name) => read(findCard(name)),
    readActive: () => read(findActiveCard()),
    readActiveName: () => findActiveCard().querySelector('h2').textContent,
    readActions: () => [...findActiveCard().querySelectorAll('button')].map(read),
    readSign: () => { const sign = document.querySelector('[data-sign]'); return sign && [...sign.lastElementChild.querySelectorAll('p')].map(read).join(' '); },
    readAnnouncement: () => read(container.querySelector('[aria-live]')),
    readBubble: () => [...document.querySelectorAll('[data-bubble] button')].map(read),
    async tapPawn(name, number) { findPawn(name, number).click(); await flush(); },
    async tapBubble(value) { [...document.querySelectorAll('[data-bubble] button')].find((button) => read(button) === String(value)).click(); await flush(); },
    async press(name) { page.findShown('button').find((button) => (button.getAttribute('aria-label') ?? read(button)) === name).click(); await flush(); },
    async roll(...values) {
      await passUntil(() => page.findButton('Lanzar'));
      dice.push(...values);
      page.tap('Lanzar');
      await flush();
    },
    // Until the dice have stopped and the player can choose.
    passUntilAsked: (text) => passUntil(() => read(findActiveCard()).includes(text)),
    // Until the match waits for someone to roll.
    passUntilRoll: () => passUntil(() => page.findButton('Lanzar')),
    passUntilSign: () => passUntil(() => document.querySelector('[data-sign]')),
  };
}
