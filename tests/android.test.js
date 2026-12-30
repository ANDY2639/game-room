import assert from 'node:assert/strict';
import { existsSync, globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const ANDROID = join(ROOT, 'scripts/android');
const read = (path) => readFileSync(join(ROOT, path), 'utf8');
const readToken = (name) => read('styles/app.css').match(new RegExp(`--color-${name}: (#\\w+);`))[1];
const resources = globSync('res/**/*.xml', { cwd: ANDROID }).map((path) => readFileSync(join(ANDROID, path), 'utf8')).join('\n');

describe('Android app', () => {
  it('packages the folder of the games', () => {
    const { webDir } = JSON.parse(read('capacitor.config.json'));
    assert.ok(existsSync(join(ROOT, webDir, 'index.html')));
  });

  it('may vibrate, as Escaleras y serpientes does', () => {
    assert.match(read('scripts/android/AndroidManifest.xml'), /<uses-permission android:name="android\.permission\.VIBRATE"/);
  });

  it('follows the device in any orientation', () => {
    assert.doesNotMatch(read('scripts/android/AndroidManifest.xml'), /screenOrientation/);
  });

  it('opens on the green of the home screen, without a white flash', () => {
    const ground = readToken('ground');
    assert.equal(JSON.parse(read('capacitor.config.json')).backgroundColor, ground);
    assert.match(resources, new RegExp(`<color name="ic_launcher_background">${ground}</color>`));
  });

  it('has an icon in the mango of the design', () => {
    assert.ok(resources.includes(`android:fillColor="${readToken('mango')}"`));
  });

  it('finds every drawing its icon and launch screen ask for', () => {
    const names = [...resources.matchAll(/@drawable\/(\w+)/g)].map(([, name]) => name);
    assert.ok(names.length > 0);
    for (const name of names) assert.ok(existsSync(join(ANDROID, `res/drawable/${name}.xml`)), name);
  });
});
