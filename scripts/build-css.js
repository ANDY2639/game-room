import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/postcss';
import postcss from 'postcss';

const SOURCE = fileURLToPath(new URL('../styles/app.css', import.meta.url));
const PUBLISHED = fileURLToPath(new URL('../www/styles/app.css', import.meta.url));

const readIfExists = (path) => readFile(path, 'utf8').catch(() => null);

const target = process.argv[2] ?? PUBLISHED;
const source = await readFile(SOURCE, 'utf8');
const { css } = await postcss([tailwindcss({ optimize: true })]).process(source, { from: SOURCE, to: target });
// Writing only real changes keeps the dev server from reloading for nothing.
if (css !== await readIfExists(target)) await writeFile(target, css);
