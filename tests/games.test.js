import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import { CATEGORIES } from '../www/src/games.js';

const WWW = fileURLToPath(new URL('../www/', import.meta.url));
const pages = CATEGORIES.flatMap(({ games }) => games).filter(({ path }) => path).map(({ path }) => path.split('#')[0]);
const playable = [...new Set(pages)];
const count = (html, pattern) => (html.match(pattern) ?? []).length;

for (const path of playable) {
  describe(path, () => {
    const file = resolve(WWW, path);
    const html = readFileSync(file, 'utf8');
    const { document } = new JSDOM(html).window;
    const stylesheets = [...document.querySelectorAll('link[rel=stylesheet]')].map((link) => link.getAttribute('href'));
    const fromGame = (href) => resolve(dirname(file), href);

    it('is a single well-formed document in Spanish', () => {
      for (const tag of [/<!doctype/gi, /<html[\s>]/gi, /<head>/gi, /<body[\s>]/gi, /<\/body>/gi, /<\/html>/gi]) {
        assert.equal(count(html, tag), 1, `${tag}`);
      }
      assert.equal(document.documentElement.lang, 'es');
      assert.ok(document.head.querySelector('title')?.textContent);
      assert.ok(document.head.querySelector('meta[name=description]')?.content);
    });

    it('needs no network', () => {
      const urls = html.match(/https?:\/\/[^\s"'`)<]+/g) ?? [];
      assert.deepEqual(urls.filter((url) => url !== 'http://www.w3.org/2000/svg'), []);
    });

    it('keeps nothing from the page host', () => {
      assert.doesNotMatch(html, /claude/i);
    });

    it('links the shared styles, which exist', () => {
      for (const name of ['fonts/fonts.css', 'shared/base.css', 'shared/back-home.css']) {
        assert.ok(stylesheets.includes(`../../${name}`), name);
      }
      for (const href of stylesheets) assert.ok(existsSync(fromGame(href)), href);
    });

    it('has a way back to the home screen', () => {
      const links = [...document.querySelectorAll('a.back-home')];
      assert.ok(links.length > 0);
      for (const link of links) {
        assert.equal(link.getAttribute('aria-label'), 'Volver a la sala');
        assert.equal(fromGame(link.getAttribute('href')), resolve(WWW, 'index.html'));
      }
    });
  });
}

describe('Memoria', () => {
  const open = (hash, saved) => {
    const { window } = new JSDOM(readFileSync(resolve(WWW, 'games/memory/index.html'), 'utf8'), {
      url: `http://localhost/games/memory/index.html${hash}`,
      runScripts: 'dangerously',
      pretendToBeVisual: true,
      beforeParse: ({ localStorage }) => saved && localStorage.setItem('mem-mode', saved),
    });
    const pressed = window.document.querySelector('.mode [aria-pressed=true]').id;
    window.close();
    return pressed;
  };

  it('opens in the mode its shortcut asks for, whatever was played last', () => {
    assert.equal(open('#duo', '1'), 'm2');
    assert.equal(open('#solo', '2'), 'm1');
  });

  it('opens in the last mode played when nothing is asked', () => {
    assert.equal(open('', '2'), 'm2');
    assert.equal(open(''), 'm1');
  });
});

describe('fonts', () => {
  const css = existsSync(`${WWW}fonts/fonts.css`) ? readFileSync(`${WWW}fonts/fonts.css`, 'utf8') : '';

  it('declares every family the app uses', () => {
    for (const family of ['Lilita One', 'Nunito', 'Fredoka', 'Grenze', 'Figtree']) {
      assert.match(css, new RegExp(`font-family: '${family}'`));
    }
  });

  it('points only to local files that exist', () => {
    const files = [...css.matchAll(/url\('([^']+)'\)/g)].map(([, url]) => url);
    assert.ok(files.length > 0);
    for (const url of files) assert.ok(existsSync(resolve(WWW, 'fonts', url)), url);
  });
});
