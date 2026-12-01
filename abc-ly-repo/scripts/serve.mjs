// Dependency-free static server for the repo root (ES modules cannot load from file://).
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml'};
export function startServer(port = 0) {
  const server = http.createServer((req, res) => {
    const p = path.normalize(path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
    if (!p.startsWith(ROOT + path.sep) || !TYPES[path.extname(p)]) { res.writeHead(404).end('not found'); return; }
    fs.readFile(p, (e, b) => e ? res.writeHead(404).end('not found') : res.writeHead(200, {'content-type': TYPES[path.extname(p)]}).end(b));
  });
  return new Promise(r => server.listen(port, '127.0.0.1', () => r({server, url: `http://127.0.0.1:${server.address().port}`})));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) startServer(8080).then(s => console.log(`ABC LY on ${s.url}/web/prototype.html`));
