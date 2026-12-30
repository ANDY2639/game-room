import { fileURLToPath } from 'node:url';

const RELEASE_TAG = /^v(\d+)\.(\d+)\.(\d+)$/;
const MINOR_STEP = 1_000;
const MAJOR_STEP = MINOR_STEP * 1_000;
const HIGHEST_CODE = 2_100_000_000; // The highest versionCode Google Play takes.

// Android installs an update only when its code is not lower than the installed one.
export function readVersion(tag) {
  const [major, minor, patch] = (RELEASE_TAG.exec(tag) ?? []).slice(1).map(Number);
  const name = [major, minor, patch].join('.');
  const code = major * MAJOR_STEP + minor * MINOR_STEP + patch;
  const isValid = tag === `v${name}` && minor < 1_000 && patch < 1_000 && code > 0 && code <= HIGHEST_CODE;
  if (!isValid) throw new Error(`"${tag}" is not a release tag. Use vX.Y.Z, from v0.0.1, with Y and Z up to 999.`);
  return { name, code };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { name, code } = readVersion(process.argv[2]);
  console.log(`name=${name}\ncode=${code}`);
}
