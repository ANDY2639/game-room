import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { LIVE_RELOAD_PATH, addReloadClient, createLiveReload, reloadKind, watchFolders } from './live-reload.js';

const DEFAULT_PORT = 8080;
const HTML = 'text/html; charset=utf-8';
export const TYPES = {
  '.html': HTML,
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

function resolvePublicFile(publicFolder, url) {
  const path = decodeURIComponent(url.split('?')[0]);
  const file = normalize(join(publicFolder, path.endsWith('/') ? `${path}index.html` : path));
  if (!file.startsWith(publicFolder + sep)) throw new Error('Outside the public folder');
  return file;
}

// Lets the home screen open the games on trial. The published pages never carry the mark.
const showTrials = (html) => html.replace('<html', '<html data-shows-trials');

async function serveFile(publicFolder, url, response) {
  try {
    const file = resolvePublicFile(publicFolder, url);
    const type = TYPES[extname(file)] ?? 'application/octet-stream';
    const content = await readFile(file);
    response.writeHead(200, { 'content-type': type, 'cache-control': 'no-store' });
    response.end(type === HTML ? addReloadClient(showTrials(content.toString())) : content);
  } catch {
    response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    response.end('Not found');
  }
}

export function createDevServer({ publicFolder, watchedFolders, buildStyles }) {
  const liveReload = createLiveReload();

  const stopWatching = watchFolders(watchedFolders, async (changedPaths) => {
    try {
      await buildStyles();
    } catch (error) {
      console.error(`Styles not built: ${error.message}`);
    }
    liveReload.notify(reloadKind(changedPaths));
  });

  return createServer((request, response) => {
    if (request.url === LIVE_RELOAD_PATH) liveReload.connect(response);
    else serveFile(publicFolder, request.url, response);
  }).on('close', stopWatching);
}

function localAddresses() {
  return Object.values(networkInterfaces()).flat().filter(({ family, internal }) => family === 'IPv4' && !internal).map(({ address }) => address);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT) || DEFAULT_PORT;
  const inProject = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url));

  // A new process each time: within one, Tailwind keeps classes that are no longer used.
  const buildStyles = () => promisify(execFile)(process.execPath, [inProject('scripts/build-css.js')]);

  await buildStyles();
  createDevServer({ publicFolder: inProject('www'), watchedFolders: [inProject('www'), inProject('styles')], buildStyles }).listen(port, () => {
    console.log(`This computer:  http://localhost:${port}`);
    for (const address of localAddresses()) console.log(`Same Wi-Fi:     http://${address}:${port}`);
    console.log('Save a file and the browser updates by itself. Ctrl+C to stop.');
  });
}
