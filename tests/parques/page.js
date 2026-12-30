// The page of the game, read the way a player does: by its words.
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const html = readFileSync(new URL('../../www/games/parques/index.html', import.meta.url), 'utf8');
const BUTTONS = 'button, a';

export function openPage() {
  const { window } = new JSDOM(html, { url: 'http://localhost/games/parques/' });
  const { document } = window;
  const isShown = (node) => !node.closest('[hidden]');
  const findShown = (selector) => [...document.querySelectorAll(selector)].filter(isShown);
  const findButton = (name) => findShown(BUTTONS).find((button) => (button.getAttribute('aria-label') ?? button.textContent.trim()) === name);
  const findGroup = (label) => document.querySelector(`[role=group][aria-label="${label}"]`);

  return {
    window, document, findShown, findButton, findGroup,
    tap: (name) => findButton(name).click(),
    // Rows of players, as they are read.
    readRows: () => findShown('li').map((row) => row.querySelector('input')?.value || row.querySelector('input')?.placeholder || row.querySelector('[data-name]').textContent),
    readPressed: (label) => [...findGroup(label).querySelectorAll('[aria-pressed=true]')].map((button) => button.textContent.trim()),
    write(label, text) {
      const field = document.querySelector(`[aria-label="${label}"]`);
      field.value = text;
      field.dispatchEvent(new window.Event('input', { bubbles: true }));
    },
  };
}
