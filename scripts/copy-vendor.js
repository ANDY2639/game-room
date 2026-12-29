import { cp } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const INSTALLED = fileURLToPath(new URL('../node_modules', import.meta.url));
const PUBLISHED = fileURLToPath(new URL('../www/vendor', import.meta.url));

// Installed file → published file. three.module.js loads three.core.js by itself.
const FILES = {
  'three/build/three.module.js': 'three/three.module.js',
  'three/build/three.core.js': 'three/three.core.js',
  'three/LICENSE': 'three/LICENSE.txt',
  'cannon-es/dist/cannon-es.js': 'cannon-es/cannon-es.js',
  'cannon-es/LICENSE': 'cannon-es/LICENSE.txt',
};

const target = process.argv[2] ?? PUBLISHED;
await Promise.all(Object.entries(FILES).map(([source, copy]) => cp(join(INSTALLED, source), join(target, copy), { dereference: true })));
