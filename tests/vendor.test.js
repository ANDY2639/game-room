import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const PUBLISHED = join(ROOT, 'www/vendor');
const listFiles = (folder) => readdirSync(folder, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile()).map((entry) => join(entry.parentPath, entry.name).slice(folder.length + 1)).sort();

describe('vendor libraries', () => {
  it('match the installed versions: run "pnpm build:vendor" if this fails', () => {
    const fresh = mkdtempSync(join(tmpdir(), 'game-room-'));
    try {
      execFileSync(process.execPath, ['scripts/copy-vendor.js', fresh], { cwd: ROOT, stdio: 'pipe' });
      assert.deepEqual(listFiles(PUBLISHED), listFiles(fresh));
      for (const file of listFiles(fresh)) assert.ok(readFileSync(join(PUBLISHED, file)).equals(readFileSync(join(fresh, file))), file);
    } finally {
      rmSync(fresh, { recursive: true });
    }
  });

  it('come with their licences', () => {
    for (const library of ['three', 'cannon-es']) assert.match(readFileSync(join(PUBLISHED, library, 'LICENSE.txt'), 'utf8'), /MIT/, library);
  });

  it('are where the dice page looks for them', () => {
    const page = join(ROOT, 'www/games/dice/index.html');
    const { imports } = JSON.parse(new JSDOM(readFileSync(page, 'utf8')).window.document.querySelector('script[type=importmap]').textContent);
    assert.deepEqual(Object.keys(imports), ['three', 'cannon-es']);
    for (const path of Object.values(imports)) assert.ok(existsSync(resolve(dirname(page), path)), path);
  });
});
