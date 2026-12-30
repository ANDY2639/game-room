import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { readVersion } from '../scripts/app-version.js';

describe('app version', () => {
  it('takes its name from the tag', () => {
    assert.equal(readVersion('v1.2.3').name, '1.2.3');
  });

  it('has a code that grows with every release, as Android asks to install an update', () => {
    const codes = ['v0.0.1', 'v0.1.0', 'v0.1.9', 'v0.1.10', 'v0.2.0', 'v0.999.999', 'v1.0.0', 'v1.0.1', 'v1.10.0', 'v2.0.0', 'v2099.999.999'].map((tag) => readVersion(tag).code);
    assert.deepEqual(codes, [...new Set(codes)].sort((one, other) => one - other));
    assert.ok(codes.every(Number.isInteger));
  });

  it('rejects a tag that is not a plain vX.Y.Z', () => {
    for (const tag of [undefined, '', '1.2.3', 'v1.2', 'v1.2.3.4', 'v1.2.3-beta', 'v01.2.3', 'v1.02.3', 'v1.2.3\ncode=9']) {
      assert.throws(() => readVersion(tag), /vX\.Y\.Z/, String(tag));
    }
  });

  it('rejects a version whose code would repeat or not fit in Android', () => {
    for (const tag of ['v0.0.0', 'v1.1000.0', 'v1.0.1000', 'v2101.0.0']) assert.throws(() => readVersion(tag), /vX\.Y\.Z/, tag);
  });

  it('is printed the way a GitHub Actions step hands over its outputs', () => {
    const script = fileURLToPath(new URL('../scripts/app-version.js', import.meta.url));
    assert.equal(execFileSync(process.execPath, [script, 'v1.2.3'], { encoding: 'utf8' }), 'name=1.2.3\ncode=1002003\n');
  });
});
