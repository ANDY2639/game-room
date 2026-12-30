import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { TYPES, createDevServer } from '../scripts/dev-server.js';
import { reloadKind } from '../scripts/live-reload.js';

describe('dev server', () => {
  let folder, server, builds;

  before(async () => {
    folder = await mkdtemp(join(tmpdir(), 'game-room-'));
    await mkdir(join(folder, 'www/styles'), { recursive: true });
    await Promise.all([
      writeFile(join(folder, 'secret.json'), '{}'),
      writeFile(join(folder, 'www/index.html'), '<html><body><h1>Sala</h1></body></html>'),
      writeFile(join(folder, 'www/main.js'), 'export {};'),
      writeFile(join(folder, 'www/cover.svg'), '<svg/>'),
      writeFile(join(folder, 'www/styles/app.css'), 'a{}'),
    ]);
    builds = 0;
    server = createDevServer({ publicFolder: join(folder, 'www'), watchedFolders: [join(folder, 'www')], buildStyles: async () => { builds += 1; } });
    await new Promise((done) => server.listen(0, '127.0.0.1', done));
  });
  after(async () => {
    server.close();
    server.closeAllConnections();
    await rm(folder, { recursive: true });
  });

  // node:http sends the path as written; fetch would clean the ".." first.
  const get = (path) => new Promise((done, fail) => {
    request({ port: server.address().port, host: '127.0.0.1', path }, (response) => {
      let body = '';
      response.setEncoding('utf8').on('data', (chunk) => { body += chunk; }).on('end', () => done({ status: response.statusCode, type: response.headers['content-type'], body }));
    }).on('error', fail).end();
  });
  const nextEvent = async (change) => {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/live-reload`);
    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
    await reader.read(); // The greeting: from here on, changes are heard.
    await change();
    const { value } = await reader.read();
    await reader.cancel();
    return value.match(/^data: (.+)$/m)[1];
  };

  it('opens the home screen at the root', async () => {
    const { status, type, body } = await get('/');
    assert.deepEqual([status, type], [200, 'text/html; charset=utf-8']);
    assert.match(body, /<h1>Sala<\/h1>/);
  });

  it('serves each file with the type the browser expects', async () => {
    assert.match((await get('/main.js')).type, /^text\/javascript/);
    assert.equal((await get('/cover.svg')).type, 'image/svg+xml');
  });

  it('answers 404 for what does not exist or is malformed', async () => {
    for (const path of ['/nope.html', '/%E0%A4%A']) assert.equal((await get(path)).status, 404, path);
  });

  it('never leaves the public folder', async () => {
    for (const path of ['/../secret.json', '/%2e%2e/secret.json', '/..%2fsecret.json']) assert.equal((await get(path)).status, 404, path);
  });

  it('adds the reload client to pages only', async () => {
    assert.match((await get('/')).body, /EventSource\('\/live-reload'\)/);
    assert.doesNotMatch((await get('/main.js')).body, /EventSource/);
  });

  it('marks its pages as the place where games are tried', async () => {
    assert.match((await get('/')).body, /<html data-shows-trials>/);
  });

  it('rebuilds the styles and reloads the page when code changes', async () => {
    const before = builds;
    assert.equal(await nextEvent(() => writeFile(join(folder, 'www/main.js'), 'export const changed = true;')), 'page');
    assert.equal(builds, before + 1);
  });

  it('swaps the styles without reloading when only they change', async () => {
    assert.equal(await nextEvent(() => writeFile(join(folder, 'www/styles/app.css'), 'b{}')), 'styles');
  });

  it('reloads the page when a script or a folder is added, renamed or deleted', { timeout: 10_000 }, async () => {
    const path = (name) => join(folder, 'www/styles', name);
    const changes = {
      'new script': () => writeFile(path('new.js'), 'export {};'),
      'renamed script': () => rename(path('new.js'), path('renamed.js')),
      'deleted script': () => rm(path('renamed.js')),
      'new folder': () => mkdir(path('new')),
      'renamed folder': () => rename(path('new'), path('renamed')),
      'deleted folder': () => rm(path('renamed'), { recursive: true }),
    };
    for (const [name, change] of Object.entries(changes)) assert.equal(await nextEvent(change), 'page', name);
  });
});

describe('reloadKind', () => {
  it('reloads the page unless every change is a stylesheet', () => {
    assert.equal(reloadKind(['a.css', 'b/c.css']), 'styles');
    assert.equal(reloadKind(['a.css', 'home.js']), 'page');
  });
});

describe('published files', () => {
  it('are all of a type the dev server knows', async () => {
    const entries = await readdir(new URL('../www/', import.meta.url), { recursive: true, withFileTypes: true });
    const extensions = new Set(entries.filter((entry) => entry.isFile()).map(({ name }) => extname(name)));
    assert.deepEqual([...extensions].filter((extension) => !(extension in TYPES)), []);
  });
});
