import assert from 'node:assert/strict';
import { createServer, request } from 'node:http';
import { after, before, describe, it } from 'node:test';
import { serveFile } from '../scripts/dev-server.js';

describe('dev server', () => {
  const server = createServer(serveFile);
  before(() => new Promise((done) => server.listen(0, '127.0.0.1', done)));
  after(() => server.close());

  // node:http sends the path as written; fetch would clean the ".." first.
  const get = (path) => new Promise((done, fail) => {
    request({ port: server.address().port, host: '127.0.0.1', path }, (response) => {
      response.resume();
      done({ status: response.statusCode, type: response.headers['content-type'] });
    }).on('error', fail).end();
  });

  it('opens the home screen at the root', async () => assert.deepEqual(await get('/'), { status: 200, type: 'text/html; charset=utf-8' }));
  it('serves scripts as modules expect', async () => assert.match((await get('/src/games.js')).type, /^text\/javascript/));
  it('serves covers as images', async () => assert.equal((await get('/covers/dice.svg')).type, 'image/svg+xml'));
  it('answers 404 for what does not exist', async () => assert.equal((await get('/nope.html')).status, 404));
  it('answers 404 for a malformed address', async () => assert.equal((await get('/%E0%A4%A')).status, 404));
  it('never leaves the public folder', async () => {
    for (const path of ['/../package.json', '/%2e%2e/package.json', '/..%2fpackage.json']) assert.equal((await get(path)).status, 404, path);
  });
});
