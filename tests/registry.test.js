import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { CATEGORIES } from '../www/src/games.js';

const inWww = (path) => fileURLToPath(new URL(`../www/${path}`, import.meta.url));
const entries = CATEGORIES.flatMap(({ games }) => games);

describe('games registry', () => {
  it('shares one title and cover between the shortcuts to the same game', () => {
    for (const { id, title, cover } of entries) {
      const shortcuts = entries.filter((entry) => entry.id === id);
      assert.ok(shortcuts.every((entry) => entry.title === title && entry.cover === cover), id);
    }
  });

  it('opens Memoria in the mode of the row it was tapped in', () => {
    const shortcut = (categoryId) => CATEGORIES.find(({ id }) => id === categoryId).games.find(({ id }) => id === 'memory');
    assert.deepEqual([shortcut('alone').path, shortcut('alone').players], ['games/memory/index.html#solo', '1']);
    assert.deepEqual([shortcut('together').path, shortcut('together').players], ['games/memory/index.html#duo', '2']);
  });

  it('never repeats a game inside one category', () => {
    for (const category of CATEGORIES) assert.equal(new Set(category.games.map(({ id }) => id)).size, category.games.length, category.id);
  });

  it('gives every game a title, its players and a self-contained cover', () => {
    for (const { id, title, players, cover } of entries) {
      assert.ok(title && players, id);
      const svg = readFileSync(inWww(cover), 'utf8');
      assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/, id);
      assert.doesNotMatch(svg, /href=|\{\{/, id);
    }
  });

  it('has only the approved games turned on', () => {
    assert.deepEqual(entries.filter(({ isReady }) => isReady).map(({ id, players }) => [id, players]), [
      ['snakes-and-ladders', '2 a 6'],
      ['dice', 'Para cualquier juego'],
      ['coin-flip', 'Para cualquier juego'],
      ['turns', '2 a 10'],
    ]);
  });

  it('offers Parqués to be tried', () => {
    assert.deepEqual(entries.filter(({ isOnTrial }) => isOnTrial).map(({ id }) => id), ['parques']);
  });

  it('points ready games, and those on trial, to an existing page', () => {
    for (const { id, path } of entries.filter((entry) => entry.isReady || entry.isOnTrial)) {
      const [page] = path.split('#');
      assert.equal(page, `games/${id}/index.html`);
      assert.ok(existsSync(inWww(page)), id);
    }
  });
});

describe('tools row', () => {
  it('offers the dice, the coin and the turns, in that order', () => {
    const { games: tools } = CATEGORIES.find(({ id }) => id === 'tools');
    assert.deepEqual(tools.map(({ id, title, players, isReady }) => ({ id, title, players, isReady })), [
      { id: 'dice', title: 'Dados', players: 'Para cualquier juego', isReady: true },
      { id: 'coin-flip', title: 'Cara o sello', players: 'Para cualquier juego', isReady: true },
      { id: 'turns', title: 'Turnos', players: '2 a 10', isReady: true },
    ]);
  });
});

describe('order of the home screen', () => {
  it('opens with the games for one player, then the ones to share, then the tools', () => {
    assert.deepEqual(CATEGORIES.map(({ id }) => id), ['alone', 'together', 'tools']);
  });
});
