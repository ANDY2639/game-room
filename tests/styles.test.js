import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const published = join(ROOT, 'www/styles/app.css');

describe('Tailwind styles', () => {
  it('are built from the current classes: run "pnpm build:css" if this fails', () => {
    const folder = mkdtempSync(join(tmpdir(), 'game-room-'));
    const fresh = join(folder, 'app.css');
    try {
      execFileSync(process.execPath, ['scripts/build-css.js', fresh], { cwd: ROOT, stdio: 'pipe' });
      assert.equal(readFileSync(published, 'utf8'), readFileSync(fresh, 'utf8'));
    } finally {
      rmSync(folder, { recursive: true });
    }
  });

  it('are linked by the dice', () => {
    assert.match(readFileSync(join(ROOT, 'www/games/dice/index.html'), 'utf8'), /href="\.\.\/\.\.\/styles\/app\.css"/);
    assert.ok(readFileSync(published, 'utf8').includes('#8e1b2e'));
  });

  it('are linked by the home screen and carry the colours of the design', () => {
    assert.match(readFileSync(join(ROOT, 'www/index.html'), 'utf8'), /href="styles\/app\.css"/);
    for (const colour of ['#0c3b30', '#072a22', '#ffc145']) assert.ok(readFileSync(published, 'utf8').includes(colour), colour);
  });

  it('stay out of the games that bring their own', () => {
    for (const id of ['match-3', 'ball-sort', 'memory', 'snakes-and-ladders']) {
      assert.doesNotMatch(readFileSync(join(ROOT, `www/games/${id}/index.html`), 'utf8'), /styles\/app\.css/, id);
    }
  });
});
