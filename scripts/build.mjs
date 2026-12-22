import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

import { files } from './assets.mjs';
const assets = await Promise.all(files.map(file => readFile(new URL('../web/' + file, import.meta.url), /\.(webp|woff2|png)$/.test(file) ? null : 'utf8')));
const accounts = process.argv.includes('--accounts');
for (const [index, content] of assets.entries()) {
  if (typeof content !== 'string' || files[index].endsWith('.txt')) continue;
  if (!content.trim() || /[ \t]+$/m.test(content) || /^(<{7}|>{7})/m.test(content)) {
    throw new Error('Empty file, trailing whitespace, or merge marker in ' + files[index]);
  }
}
if (accounts) {
  const key = process.env.TEST_SUPABASE_KEY;
  if (!/^sb_publishable_[\w-]+$/.test(key)) throw new Error('Set TEST_SUPABASE_KEY to the test publishable key.');
  const { build } = await import('esbuild');
  const bundle = await build({
    entryPoints: ['web/account-client.mjs'], platform: 'browser', format: 'esm', bundle: true,
    define: { TEST_SUPABASE_KEY: JSON.stringify(key) }, minify: true, write: false
  });
  assets[files.indexOf('account.mjs')] = bundle.outputFiles[0].text;
  const manifest = files.indexOf('manifest.webmanifest');
  assets[manifest] = assets[manifest].replaceAll('Reading Stack', 'Reading Stack Test');
  assets[0] = assets[0].replaceAll('Reading Stack</title>', 'Reading Stack Test</title>');
}
for (const reference of assets[0].matchAll(/(?:href|src)="\.\/([^"]+)"/g)) {
  if (!files.includes(reference[1])) throw new Error('Missing asset: ' + reference[1]);
}
const ids = new Set();
for (const [, id] of assets[0].matchAll(/\bid="([^"]+)"/g)) {
  if (ids.has(id)) throw new Error('Duplicate id: ' + id);
  ids.add(id);
}
const dist = new URL(accounts ? '../dist-accounts/' : '../dist/', import.meta.url);
await mkdir(dist, { recursive: true });
// A fresh page must not reuse modules cached before a new control was added.
const worker = await readFile(new URL('sw.js', import.meta.url), 'utf8');
const hash = createHash('sha256').update(worker);
for (const asset of assets) hash.update(asset);
const version = hash.digest('hex').slice(0, 16);
const assetPath = /(['"])(\.\/[\w.-]+\.(?:css|mjs|webp|woff2|png|webmanifest))\1/g;
function assetUrl(path) {
  // Keep the Home Screen icon at the same plain URL across releases.
  return path === './apple-touch-icon.png' ? path : path + '?v=' + version;
}
const offline = {};
await Promise.all(files.map((file, index) => {
  const asset = assets[index];
  const output = typeof asset === 'string' ? asset.replace(assetPath, (_, quote, path) => quote + assetUrl(path) + quote) : asset;
  if (!file.endsWith('.txt')) {
    const path = file === 'index.html' ? './' : assetUrl('./' + file);
    offline[path] = 'sha256-' + createHash('sha256').update(output).digest('base64');
  }
  return writeFile(new URL(file, dist), output);
}));
await writeFile(new URL('sw.js', dist),
  `const version = '${version}';\nconst assets = ${JSON.stringify(offline, null, 2)};\n` + worker);
console.log('Built static files in ' + dist.pathname);
