import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const files = ['index.html', 'style.css', 'main.mjs', 'stack.mjs', 'scene.mjs'];
const assets = await Promise.all(files.map(file => readFile(new URL('../web/' + file, import.meta.url), 'utf8')));
for (const [index, content] of assets.entries()) {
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
const version = createHash('sha256').update(JSON.stringify(assets)).digest('hex').slice(0, 16);
await Promise.all(files.map((file, index) => {
  const output = assets[index].replace(/(['"]\.\/[\w.-]+\.(?:css|mjs))(?=['"])/g, '$1?v=' + version);
  return writeFile(new URL(file, dist), output);
}));
console.log('Built static files in dist/.');
