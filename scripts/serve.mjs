import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { files, mime, prototypeFiles, withPrototype } from './assets.mjs';

const port = Number(process.env.PORT ?? 3000);
const assets = new Map([...files, ...prototypeFiles].map(file => ['/' + file, [file, mime[file.split('.').at(-1)]]]));
assets.set('/', assets.get('/index.html'));
createServer(async (req, res) => {
  const asset = assets.get((req.url ?? '/').split('?')[0]);
  if (!asset) {
    res.writeHead(404).end('Not found');
    return;
  }
  try {
    const content = await readFile(new URL('../web/' + asset[0], import.meta.url));
    res.writeHead(200, { 'Content-Type': asset[1] }).end(asset[0] === 'index.html' ? withPrototype(content.toString()) : content);
  } catch {
    res.writeHead(500).end('Could not load this file');
  }
}).listen(port, '0.0.0.0', () => console.log('Reading stack: http://localhost:' + port));
