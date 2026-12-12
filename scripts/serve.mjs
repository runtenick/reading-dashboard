import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const port = Number(process.env.PORT ?? 3000);
const assets = new Map([
  ['/', ['index.html', 'text/html']],
  ['/index.html', ['index.html', 'text/html']],
  ['/style.css', ['style.css', 'text/css']],
  ['/main.mjs', ['main.mjs', 'text/javascript']],
  ['/stack.mjs', ['stack.mjs', 'text/javascript']],
  ['/scene.mjs', ['scene.mjs', 'text/javascript']],
  ...['mug', 'wood', 'grain', 'light'].map(name => ['/' + name + '.svg', [name + '.svg', 'image/svg+xml']]),
]);
createServer(async (req, res) => {
  const asset = assets.get((req.url ?? '/').split('?')[0]);
  if (!asset) {
    res.writeHead(404).end('Not found');
    return;
  }
  try {
    const content = await readFile(new URL('../web/' + asset[0], import.meta.url));
    res.writeHead(200, { 'Content-Type': asset[1] + '; charset=utf-8' }).end(content);
  } catch {
    res.writeHead(500).end('Could not load this file');
  }
}).listen(port, '0.0.0.0', () => console.log('Reading stack: http://localhost:' + port));
