import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const FOLDER = fileURLToPath(new URL('../../www/games/snakes-and-ladders/', import.meta.url));
const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';
const files = globSync('**/*.{html,css,js}', { cwd: FOLDER });
const readGameFile = (path) => readFileSync(`${FOLDER}${path}`, 'utf8');

describe('files of the game', () => {
  it('load nothing from the network', () => {
    assert.ok(files.length > 3);
    for (const path of files) {
      const addresses = readGameFile(path).match(/(?:https?:)?\/\/[\w-]+\.[^\s"'`)<]+/g) ?? [];
      assert.deepEqual(addresses.filter((address) => address !== SVG_NAMESPACE), [], path);
    }
  });

  it('speak of buffs and debuffs, never of boosters or mines', () => {
    for (const path of files) assert.doesNotMatch(readGameFile(path), /booster|\bminas?\b|megamina/i, path);
  });
});
