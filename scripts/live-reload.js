import { statSync, watch } from 'node:fs';
import { join } from 'node:path';

export const LIVE_RELOAD_PATH = '/live-reload';

const SETTLE_TIME = 80; // Editors touch several files, or one file several times, per save.

const CLIENT = `<script>
new EventSource('${LIVE_RELOAD_PATH}').addEventListener('message', ({ data }) => {
  if (data === 'page') return location.reload();
  for (const link of document.querySelectorAll('link[rel=stylesheet]')) link.href = link.href.split('?')[0] + '?' + Date.now();
});
</script>`;

export function addReloadClient(html) {
  return html.replace(/<\/body>/i, `${CLIENT}\n</body>`);
}

export function reloadKind(changedPaths) {
  return changedPaths.every((path) => path.endsWith('.css')) ? 'styles' : 'page';
}

export function createLiveReload() {
  const clients = new Set();

  return {
    connect(response) {
      response.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' });
      response.write(': connected\n\n');
      clients.add(response);
      response.on('close', () => clients.delete(response));
    },
    notify(kind) {
      for (const client of clients) client.write(`data: ${kind}\n\n`);
    },
  };
}

function isFolder(path) {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false; // Already deleted, or locked by Windows while it is being deleted.
  }
}

// Calls back once per burst of changes, and returns a function that stops watching.
export function watchFolders(folders, handleChanges) {
  const changedPaths = new Set();
  let timer;

  const watchers = folders.map((folder) => watch(folder, { recursive: true }, (event, path) => {
    if (!path) return;
    // Windows also reports the folder that holds a changed file. What is added, renamed or deleted arrives as 'rename'.
    if (event === 'change' && isFolder(join(folder, path))) return;
    changedPaths.add(path);
    clearTimeout(timer);
    timer = setTimeout(() => {
      const burst = [...changedPaths];
      changedPaths.clear();
      handleChanges(burst);
    }, SETTLE_TIME);
  }));

  return () => {
    clearTimeout(timer);
    for (const watcher of watchers) watcher.close();
  };
}
