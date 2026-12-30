import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeEach, describe, it } from 'node:test';
import { JSDOM } from 'jsdom';
import { renderCategories } from '../www/src/home.js';

const ready = { id: 'chess', title: 'Ajedrez', players: '2', path: 'games/chess/index.html', cover: 'covers/chess.svg', isReady: true };
const upcoming = { id: 'go', title: 'Go <b>', players: '2', path: 'games/go/index.html', cover: 'covers/go.svg', isReady: false };
const onTrial = { id: 'ludo', title: 'Parqués', players: '2 a 6', path: 'games/ludo/index.html', cover: 'covers/ludo.svg', isReady: false, isOnTrial: true };
const categories = [
  { id: 'together', title: 'Para jugar juntos', games: [ready, upcoming, onTrial] },
  { id: 'alone', title: 'Para jugar solo', games: [ready] },
];

describe('home screen', () => {
  let root;

  beforeEach(() => {
    root = new JSDOM('<main></main>').window.document.querySelector('main');
    renderCategories(root, categories);
  });

  it('shows one labelled row per category, in order', () => {
    const rows = [...root.querySelectorAll('section')];
    assert.deepEqual(rows.map((row) => row.querySelector('h2').textContent), ['Para jugar juntos', 'Para jugar solo']);
    for (const row of rows) assert.equal(row.getAttribute('aria-labelledby'), row.querySelector('h2').id);
  });

  it('links a playable game to its page and tells how many play', () => {
    const card = root.querySelector('a');
    assert.equal(card.getAttribute('href'), ready.path);
    assert.equal(card.querySelector('[data-title]').textContent, 'Ajedrez');
    assert.equal(card.querySelector('[data-players]').textContent, '2');
    assert.equal(card.querySelector('img').getAttribute('src'), ready.cover);
  });

  it('shows a game that is not ready as "Pronto", without a link', () => {
    const card = root.querySelector('[data-upcoming]');
    assert.equal(card.closest('a'), null);
    assert.equal(card.querySelector('[data-players]').textContent, 'Pronto');
  });

  it('opens a game on trial only where games are being tried', () => {
    const findTrialCard = () => [...root.querySelectorAll('[data-title]')].find((title) => title.textContent === onTrial.title).closest('a, div');
    assert.ok(findTrialCard().matches('[data-upcoming]'));
    root.ownerDocument.documentElement.toggleAttribute('data-shows-trials', true);
    renderCategories(root, categories);
    assert.equal(findTrialCard().getAttribute('href'), onTrial.path);
    assert.equal(findTrialCard().querySelector('[data-players]').textContent, '2 a 6');
    assert.equal(root.querySelectorAll('[data-upcoming]').length, 1, 'the ones not on trial stay closed');
  });

  it('writes titles as text, never as markup', () => {
    assert.equal(root.querySelector('[data-upcoming] [data-title]').textContent, 'Go <b>');
    assert.equal(root.querySelector('[data-title] b'), null);
  });

  it('gives every row both arrows, named for what they do', () => {
    for (const row of root.querySelectorAll('section')) {
      assert.deepEqual([...row.querySelectorAll('button')].map((button) => button.getAttribute('aria-label')), ['Ver los juegos anteriores', 'Ver los juegos siguientes']);
    }
  });
});

describe('home page', () => {
  it('goes by the name of the app, in English, on a page in Spanish', () => {
    const { document } = new JSDOM(readFileSync(new URL('../www/index.html', import.meta.url), 'utf8')).window;
    const heading = document.querySelector('h1');
    assert.deepEqual([document.title, heading.textContent], ['Game Room', 'Game Room']);
    assert.deepEqual([document.documentElement.lang, heading.lang], ['es', 'en']);
  });
});
