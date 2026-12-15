import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

import { files as appFiles, prototypeFiles, withPrototype } from './assets.mjs';
const prototype = process.argv.includes('--prototype');
const files = prototype ? [...appFiles, ...prototypeFiles] : appFiles;
const assets = await Promise.all(files.map(file => readFile(new URL('../web/' + file, import.meta.url), /\.(webp|woff2)$/.test(file) ? null : 'utf8')));
if (prototype) assets[0] = withPrototype(assets[0]);
for (const [index, content] of assets.entries()) {
  if (typeof content !== 'string' || files[index].endsWith('.txt')) continue;
  if (!content.trim() || /[ \t]+$/m.test(content) || /^(<{7}|>{7})/m.test(content)) {
    throw new Error('Empty file, trailing whitespace, or merge marker in ' + files[index]);
  }
}
for (const reference of assets[0].matchAll(/(?:href|src)="\.\/([^"]+)"/g)) {
  if (!files.includes(reference[1])) throw new Error('Missing asset: ' + reference[1]);
}
const ids = new Set();
for (const [, id] of assets[0].matchAll(/\bid="([^"]+)"/g)) {
  if (ids.has(id)) throw new Error('Duplicate id: ' + id);
  ids.add(id);
}
const dist = new URL('../dist/', import.meta.url);
await mkdir(dist, { recursive: true });
// A fresh page must not reuse modules cached before a new control was added.
const hash = createHash('sha256');
for (const asset of assets) hash.update(asset);
const version = hash.digest('hex').slice(0, 16);
await Promise.all(files.map((file, index) => {
  const output = typeof assets[index] !== 'string' ? assets[index] : assets[index].replace(/(['"]\.\/[\w.-]+\.(?:css|mjs|webp|woff2))(?=['"])/g, '$1?v=' + version);
  return writeFile(new URL(file, dist), output);
}));
console.log('Built static files in dist/.');
